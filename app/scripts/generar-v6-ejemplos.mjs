// Genera la migración V6 de la API con los reportes de ejemplo de la app.
//
// Uso (desde la carpeta "rios-panama-app 2.0"):
//   node scripts/generar-v6-ejemplos.mjs
//
// Usa la MISMA fórmula que la app (src/data/generarReportes.js), así los
// reportes guardados en la base son idénticos a los que la app muestra como
// ejemplo: mismo río, punto sobre el cauce, tipo, gravedad, descripción, marca
// y número de confirmaciones. Las fechas se guardan como "hace N días",
// contados desde el día en que Flyway aplique la migración.
//
// IMPORTANTE: una vez aplicada la V6 en la base, NO vuelvas a generar ni editar
// ese archivo (Flyway detectaría el cambio y la API no arrancaría). Cualquier
// cambio posterior va en una migración nueva (V7, V8...).
import { createServer } from "vite";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destino = path.resolve(
  raizApp,
  "../rios-panama-api/src/main/resources/db/migration/V6__reportes_ejemplo.sql"
);

// Cuántos "vecinos de ejemplo" se crean para las confirmaciones. Debe ser al
// menos el número máximo de confirmaciones que genera la fórmula (hoy, 10).
const VECINOS_EJEMPLO = 12;

// La base de datos solo acepta: nuevo, enviado a autoridad, atendido.
// La fórmula de ejemplo usa además "en revisión", que se guarda como el estado más parecido.
const ESTADOS = { nuevo: "nuevo", "en revisión": "enviado a autoridad", atendido: "atendido" };

// Carga generarReportes.js con Vite (igual que lo hace la app), porque importa un JSON.
const vite = await createServer({ root: raizApp, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
let reportes;
try {
  const { generarReportesEjemplo } = await vite.ssrLoadModule("/src/data/generarReportes.js");
  reportes = generarReportesEjemplo();
} finally {
  await vite.close();
}

const texto = (s) => `'${String(s).replace(/'/g, "''")}'`;
const coord = (n) => Number(n).toFixed(6);
const hoy = Date.parse(new Date().toISOString().slice(0, 10));
const diasAtras = (fecha) => Math.round((hoy - Date.parse(fecha)) / 86400000);
// Mediodía (hora de Panamá) de hace N días, calculado al aplicar la migración.
const fechaSql = (dias) =>
  `(((now() AT TIME ZONE 'America/Panama')::date - ${dias}) + time '12:00') AT TIME ZONE 'America/Panama'`;

const maxConfirmaciones = Math.max(...reportes.map((r) => r.confirmaciones));
if (maxConfirmaciones > VECINOS_EJEMPLO) {
  throw new Error(`Hay reportes con ${maxConfirmaciones} confirmaciones: sube VECINOS_EJEMPLO.`);
}
for (const r of reportes) {
  if (!ESTADOS[r.estado]) throw new Error(`Estado desconocido en los datos de ejemplo: ${r.estado}`);
}

const totalMarcas = reportes.reduce((n, r) => n + (r.marcas?.length ?? 0), 0);
const totalConfirmaciones = reportes.reduce((n, r) => n + r.confirmaciones, 0);
const porRio = {};
reportes.forEach((r) => (porRio[r.rio] = (porRio[r.rio] || 0) + 1));

const lineas = [];
lineas.push(`-- V6__reportes_ejemplo.sql
-- GENERADO AUTOMÁTICAMENTE por scripts/generar-v6-ejemplos.mjs (app "rios-panama-app 2.0").
-- No lo edites a mano. Una vez aplicado, no se modifica: los cambios van en V7, V8...
--
-- Carga los ${reportes.length} reportes de ejemplo que la app generaba en el navegador, para que
-- el mapa, las alertas de foco crítico y las tendencias no empiecen vacíos.
-- Son datos ILUSTRATIVOS (generados con una fórmula), no reportes de vecinos reales:
-- quedan marcados con es_ejemplo = true. La app no muestra esa marca.
--
-- Reportes por río:
${Object.entries(porRio).map(([rio, n]) => `--   ${rio}: ${n}`).join("\n")}
--
-- Para BORRAR todos los datos de ejemplo más adelante (reportes, sus tipos, marcas y
-- confirmaciones, y los vecinos de ejemplo):
--   DELETE FROM reportes WHERE es_ejemplo = true;
--   DELETE FROM usuarios WHERE es_ejemplo = true;
--
-- Para "rejuvenecer" las fechas de los ejemplos (que el más reciente quede en hoy),
-- sin tocar los reportes reales:
--   UPDATE reportes SET creado_en = creado_en + (now() - (SELECT max(creado_en) FROM reportes WHERE es_ejemplo))
--   WHERE es_ejemplo = true;

-- 1. Marca para distinguir los datos de ejemplo de los reales.
ALTER TABLE usuarios ADD COLUMN es_ejemplo BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE reportes ADD COLUMN es_ejemplo BOOLEAN NOT NULL DEFAULT false;

-- 2. Vecinos de ejemplo (solo para las confirmaciones "Yo también").
--    No pueden iniciar sesión: su clave_hash no es un hash válido.
--    El dominio .invalid está reservado y nunca corresponde a un correo real.
INSERT INTO usuarios (nombre, correo, clave_hash, rol, es_ejemplo) VALUES
${Array.from({ length: VECINOS_EJEMPLO }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  return `    ('Vecino de ejemplo ${n}', 'vecino${n}@ejemplo.invalid', '!', 'CIUDADANO', true)`;
}).join(",\n")};

-- 3. Reportes de ejemplo, cada uno con su tipo, su marca (si tiene) y sus confirmaciones.`);

reportes.forEach((r, i) => {
  const partes = [];
  partes.push(`-- ${i + 1}/${reportes.length} · ${r.rio} · ${r.fecha} (hace ${diasAtras(r.fecha)} días) · ${r.severidad}`);
  partes.push(`WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, ${coord(r.lat)}, ${coord(r.lng)}, ${texto(r.severidad)}, ${texto(ESTADOS[r.estado])},
           ${texto(r.descripcion)}, ${fechaSql(diasAtras(r.fecha))}, true
    FROM rios WHERE nombre = ${texto(r.rio)}
    RETURNING id
)`);
  partes.push(`, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = ${texto(r.tipo)}
)`);
  if (r.marcas?.length) {
    partes.push(`, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN (${r.marcas.map(texto).join(", ")})
)`);
  }
  partes.push(`INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT ${r.confirmaciones}) u;
`);
  lineas.push(partes.join("\n"));
});

lineas.push(`-- 4. Comprobación: si algún río, tipo o marca no se encontró, la migración se
--    cancela completa y la base queda como estaba.
DO $$
DECLARE
    n_reportes INT; n_tipos INT; n_marcas INT; n_confirmaciones INT;
BEGIN
    SELECT count(*) INTO n_reportes FROM reportes WHERE es_ejemplo;
    SELECT count(*) INTO n_tipos FROM reporte_tipos rt JOIN reportes r ON r.id = rt.reporte_id WHERE r.es_ejemplo;
    SELECT count(*) INTO n_marcas FROM reporte_marcas rm JOIN reportes r ON r.id = rm.reporte_id WHERE r.es_ejemplo;
    SELECT count(*) INTO n_confirmaciones FROM confirmaciones c JOIN reportes r ON r.id = c.reporte_id WHERE r.es_ejemplo;
    IF n_reportes <> ${reportes.length} OR n_tipos <> ${reportes.length} OR n_marcas <> ${totalMarcas} OR n_confirmaciones <> ${totalConfirmaciones} THEN
        RAISE EXCEPTION 'V6: datos incompletos. Reportes %/${reportes.length}, tipos %/${reportes.length}, marcas %/${totalMarcas}, confirmaciones %/${totalConfirmaciones}',
            n_reportes, n_tipos, n_marcas, n_confirmaciones;
    END IF;
END $$;
`);

await writeFile(destino, lineas.join("\n\n"), "utf8");
console.log(`Listo: ${reportes.length} reportes, ${totalMarcas} marcas, ${totalConfirmaciones} confirmaciones.`);
console.log(`Archivo: ${destino}`);
console.log("Por río:", porRio);
