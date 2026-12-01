// Agrega el cauce REAL de un río al mapa, tomándolo de OpenStreetMap.
//
// Uso (desde la carpeta raíz del proyecto React, con internet):
//   node scripts/agregar-rio.mjs "Río Curundú" "Curund"
//
//   1.º argumento: nombre EXACTO como se usa en la app (con tilde): "Río Curundú"
//   2.º argumento: parte del nombre para buscarlo en OpenStreetMap ("Curund" encuentra
//                  "Río Curundú" y "Rio Curundu")
//   3.º argumento (opcional): zona de búsqueda "sur,oeste,norte,este".
//                  Por defecto cubre la ciudad de Panamá y alrededores.
//
// El resultado se guarda en src/data/riosTrazos.json (© colaboradores de
// OpenStreetMap, licencia ODbL). Si el río ya estaba, se reemplaza su trazo.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const [nombre, patronCrudo, zona = "8.85,-79.70,9.15,-79.35"] = process.argv.slice(2);

if (!nombre || !patronCrudo) {
  console.log('Uso: node scripts/agregar-rio.mjs "Río Curundú" "Curund" [sur,oeste,norte,este]');
  process.exit(1);
}

// Solo letras, números, espacios y guiones: evita romper la consulta.
const patron = patronCrudo.replace(/[^\p{L}\p{N} -]/gu, "");
if (!/^(-?\d+(\.\d+)?,){3}-?\d+(\.\d+)?$/.test(zona)) {
  console.error('La zona debe tener la forma "sur,oeste,norte,este", por ejemplo "8.85,-79.70,9.15,-79.35".');
  process.exit(1);
}

const SERVIDORES = process.env.OVERPASS_URL
  ? [process.env.OVERPASS_URL]
  : [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.private.coffee/api/interpreter",
      "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
    ];
const ESPERA_MS = Number(process.env.ESPERA_MS) || 8000; // pausa antes de reintentar si el servidor está ocupado
const TOLERANCIA = 0.0002; // grados (unos 20 m): quita puntos que no cambian la forma del río
const ARCHIVO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "data", "riosTrazos.json");

const consulta =
  `[out:json][timeout:60];` +
  `way["waterway"~"^(river|stream|canal|drain)$"]["name"~"${patron}",i](${zona});` +
  `out geom;`;

const pausa = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function descargar() {
  let ultimoError;
  for (const servidor of SERVIDORES) {
    // Hasta 2 intentos por servidor: si está ocupado (429 o 504) espera y reintenta una vez.
    for (let intento = 1; intento <= 2; intento++) {
      try {
        console.log(`Consultando ${new URL(servidor).host}...`);
        // Los servidores de OpenStreetMap piden una petición POST que se identifique;
        // sin esto algunos responden 406 (no aceptado).
        const res = await fetch(servidor, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
            "User-Agent": "rios-panama-app/1.0 (proyecto universitario; scripts/agregar-rio.mjs)",
          },
          body: `data=${encodeURIComponent(consulta)}`,
          signal: AbortSignal.timeout(75000),
        });
        if (!res.ok) {
          const error = new Error(`respondió ${res.status}`);
          error.reintentable = res.status === 429 || res.status === 504;
          throw error;
        }
        return await res.json();
      } catch (error) {
        ultimoError = error;
        if (error.reintentable && intento === 1) {
          console.log(`  El servidor está ocupado (${error.message}). Esperando unos segundos para reintentar...`);
          await pausa(ESPERA_MS);
          continue;
        }
        console.log(`  No funcionó (${error.message}). Probando otro servidor...`);
        break;
      }
    }
  }
  throw new Error(`No se pudo consultar OpenStreetMap: ${ultimoError?.message}`);
}

// Distancia de un punto a un segmento, en grados (igual que hace la app).
function distanciaASegmento([pLat, pLng], [aLat, aLng], [bLat, bLng]) {
  const dLat = bLat - aLat;
  const dLng = bLng - aLng;
  const largo = dLat * dLat + dLng * dLng;
  const t = largo ? Math.max(0, Math.min(1, ((pLat - aLat) * dLat + (pLng - aLng) * dLng) / largo)) : 0;
  return Math.hypot(aLat + t * dLat - pLat, aLng + t * dLng - pLng);
}

// Douglas-Peucker: conserva solo los puntos que definen la forma de la línea.
function simplificar(puntos, tolerancia) {
  if (puntos.length < 3) return puntos;
  const conservar = new Array(puntos.length).fill(false);
  conservar[0] = conservar[puntos.length - 1] = true;
  const pila = [[0, puntos.length - 1]];
  while (pila.length > 0) {
    const [ini, fin] = pila.pop();
    let maxima = 0;
    let indice = -1;
    for (let i = ini + 1; i < fin; i++) {
      const d = distanciaASegmento(puntos[i], puntos[ini], puntos[fin]);
      if (d > maxima) {
        maxima = d;
        indice = i;
      }
    }
    if (indice !== -1 && maxima > tolerancia) {
      conservar[indice] = true;
      pila.push([ini, indice], [indice, fin]);
    }
  }
  return puntos.filter((_, i) => conservar[i]);
}

const datos = await descargar();
const tramosOsm = (datos.elements || []).filter((e) => e.type === "way" && Array.isArray(e.geometry));

if (tramosOsm.length === 0) {
  console.error(`\nNo se encontró ningún cauce con "${patron}" en esa zona de OpenStreetMap.`);
  console.error("Prueba con otra parte del nombre, o con una zona más grande (tercer argumento).");
  process.exit(1);
}

// Muestra qué nombres se encontraron, para comprobar que es el río correcto.
const nombresEncontrados = {};
for (const t of tramosOsm) {
  const n = t.tags?.name || "(sin nombre)";
  nombresEncontrados[n] = (nombresEncontrados[n] || 0) + 1;
}
console.log("\nEncontrado en OpenStreetMap:");
for (const [n, cantidad] of Object.entries(nombresEncontrados)) console.log(`  - ${n}: ${cantidad} tramo(s)`);

const tramos = tramosOsm
  .map((t) => simplificar(t.geometry.map((p) => [p.lat, p.lon]), TOLERANCIA))
  .map((tramo) => tramo.map(([lat, lng]) => [Number(lat.toFixed(5)), Number(lng.toFixed(5))]))
  .filter((tramo) => tramo.length >= 2);

const trazos = JSON.parse(await readFile(ARCHIVO, "utf-8"));
const yaExistia = nombre in trazos;
trazos[nombre] = tramos;
await writeFile(ARCHIVO, JSON.stringify(trazos));

const puntos = tramos.reduce((suma, t) => suma + t.length, 0);
console.log(`\n${yaExistia ? "Actualizado" : "Agregado"}: ${nombre} → ${tramos.length} tramo(s), ${puntos} puntos.`);
console.log("Guardado en src/data/riosTrazos.json. Recarga la app para verlo.");
