// Datos y funciones que comparten las pantallas del panel.
import { diaPanama } from "../utils/fecha";
import { puntoMasCercanoEnRio } from "../data/riosTrazos";

export const SEVERIDAD = {
  critico: { label: "Crítico", fondo: "#fbe3e3", texto: "#9b1c1c", color: "#c0392b", orden: 0 },
  moderado: { label: "Moderado", fondo: "#fcefcf", texto: "#7a4d00", color: "#d99a1c", orden: 1 },
  leve: { label: "Leve", fondo: "#ddf3e4", texto: "#1e6b3a", color: "#2e8b57", orden: 2 },
};

// Estados de la base de datos, en el orden en que avanza un reporte.
export const ESTADOS = [
  { id: "nuevo", label: "Nuevo", fondo: "#e7e0f6", texto: "#4b3a82" },
  { id: "en revisión", label: "En revisión", fondo: "#fcefcf", texto: "#7a4d00" },
  { id: "enviado a autoridad", label: "Enviado a la autoridad", fondo: "#dcebfa", texto: "#1f4e7a" },
  { id: "atendido", label: "Atendido", fondo: "#ddf3e4", texto: "#1e6b3a" },
  { id: "rechazado", label: "Rechazado", fondo: "#fbe3e3", texto: "#9b1c1c" },
];
export const ESTADO = Object.fromEntries(ESTADOS.map((e) => [e.id, e]));
const ABIERTOS = new Set(["nuevo", "en revisión", "enviado a autoridad"]);

export const SIN_RIO = "Punto sin identificar";
export const MOTIVOS_RECHAZO = ["Reporte duplicado", "La foto no corresponde", "No está en un río"];
export const MOTIVO_MAXIMO = 200;

export const esAbierto = (estado) => ABIERTOS.has(estado);

// Activo: abierto y creado hoy o en los N días anteriores (la misma regla que usa la API).
export function esActivo(r, regla) {
  return esAbierto(r.estado) && r.fecha >= diaPanama(regla.ventanaDias);
}

// Para buscar sin importar mayúsculas ni tildes ("rio abajo" encuentra "Río Abajo").
export function normalizar(texto) {
  return String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

// "hace 5 min", "hace 3 h", "hace 2 d"
export function hace(iso) {
  const minutos = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  return `hace ${Math.round(horas / 24)} d`;
}

// "2 dic 2026, 4:05 p. m." con la hora de Panamá. El mes va en letras: "02/12" se confunde
// porque en Panamá se escribe primero el mes.
const formatoFecha = new Intl.DateTimeFormat("es-PA", { timeZone: "America/Panama", day: "numeric", month: "numeric", year: "numeric" });
const formatoHora = new Intl.DateTimeFormat("es-PA", { timeZone: "America/Panama", hour: "numeric", minute: "2-digit" });
const MESES_FECHA = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function fechaHora(iso) {
  const fecha = new Date(iso);
  const partes = Object.fromEntries(formatoFecha.formatToParts(fecha).map((p) => [p.type, p.value]));
  return `${Number(partes.day)} ${MESES_FECHA[Number(partes.month) - 1]} ${partes.year}, ${formatoHora.format(fecha)}`;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
// "2026-11" -> "nov"
export const mesCorto = (aaaamm) => MESES[Number(aaaamm.slice(5, 7)) - 1];

// Distancia en metros del punto al cauce dibujado de un río (Infinity si no tiene trazo).
export function distanciaAlRio(nombreRio, lat, lng) {
  const punto = puntoMasCercanoEnRio(nombreRio, lat, lng);
  if (!punto) return Infinity;
  const m = 111320;
  const dy = (lat - punto.lat) * m;
  const dx = (lng - punto.lng) * m * Math.cos((lat * Math.PI) / 180);
  return Math.hypot(dx, dy);
}

export function distanciaLegible(metros) {
  if (!Number.isFinite(metros)) return "sin trazo";
  return metros < 1000 ? `${Math.round(metros)} m` : `${(metros / 1000).toFixed(1)} km`;
}

// Un río "con datos incompletos": le falta alguno de los datos de su ficha.
export function faltanDatos(rio) {
  return ["cuenca", "superficie", "longitud", "vertiente", "usoPrincipal"].some((k) => !rio[k]);
}

// Descarga un archivo (por ejemplo el CSV) en el navegador.
export function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
