// ---------------------------------------------------------------------------
// Fechas y horas de los mensajes de la Comunidad (con la hora del dispositivo).
// Reciben la fecha en formato ISO, por ejemplo "2026-11-27T14:05:00Z".
// ---------------------------------------------------------------------------
const diasSemana = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const mesesCortos = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function inicioDelDia(fecha) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

function diasDeDiferencia(iso) {
  const hoy = inicioDelDia(new Date());
  const dia = inicioDelDia(new Date(iso));
  return Math.round((hoy - dia) / 86400000);
}

// "4:12 p. m."
export function horaCorta(iso) {
  const fecha = new Date(iso);
  const horas = fecha.getHours();
  const minutos = String(fecha.getMinutes()).padStart(2, "0");
  return `${horas % 12 || 12}:${minutos} ${horas < 12 ? "a. m." : "p. m."}`;
}

// Separador de días dentro del chat: "Hoy", "Ayer" o "24 nov".
export function etiquetaDia(iso) {
  const diferencia = diasDeDiferencia(iso);
  if (diferencia === 0) return "Hoy";
  if (diferencia === 1) return "Ayer";
  const fecha = new Date(iso);
  return `${fecha.getDate()} ${mesesCortos[fecha.getMonth()]}`;
}

// Hora del último mensaje en la lista de canales: "9:30 a. m.", "Ayer", "Lun" o "24 nov".
export function momentoCorto(iso) {
  const diferencia = diasDeDiferencia(iso);
  if (diferencia === 0) return horaCorta(iso);
  if (diferencia === 1) return "Ayer";
  if (diferencia < 7) return diasSemana[new Date(iso).getDay()];
  return etiquetaDia(iso);
}

// ---------------------------------------------------------------------------
// Días de Panamá. La API manda la fecha de los reportes como día de Panamá
// ("2026-11-30"), así que se compara con el día de Panamá y no con el de UTC
// (que cambia a las 7 p. m. hora de Panamá).
// ---------------------------------------------------------------------------
const MS_POR_DIA = 24 * 60 * 60 * 1000; // Panamá no cambia de hora: todos los días duran 24 h
const formatoDiaPanama = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Panama",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Día de Panamá hace "dias" días, como "2026-11-30". Sin parámetro: hoy.
export function diaPanama(dias = 0) {
  return formatoDiaPanama.format(new Date(Date.now() - dias * MS_POR_DIA));
}

const nombresMes = {
  "01": "Ene", "02": "Feb", "03": "Mar", "04": "Abr", "05": "May", "06": "Jun",
  "07": "Jul", "08": "Ago", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dic",
};

// "2026-11-13" -> "13 nov 2026" (fecha de las noticias).
export function fechaConAnio(fechaStr) {
  const [anio, mes, dia] = fechaStr.split("-").map(Number);
  return `${dia} ${mesesCortos[mes - 1]} ${anio}`;
}

// Grupo al que pertenece una fecha en la lista de "Reportes recientes":
// "Hoy", "Esta semana" (últimos 7 días) o "Anteriores".
export function grupoDeFecha(fechaStr) {
  if (fechaStr >= diaPanama()) return "Hoy";
  if (fechaStr >= diaPanama(7)) return "Esta semana";
  return "Anteriores";
}

// "Hoy", "Ayer" o la fecha formateada, calculado con la fecha real del
// dispositivo (no es un texto fijo). Se usa tanto en el detalle del río como
// en la lista de "Reportes recientes".
export function formatearFechaRelativa(fechaStr) {
  if (fechaStr === diaPanama()) return "Hoy";
  if (fechaStr === diaPanama(1)) return "Ayer";
  const [, mes, dia] = fechaStr.split("-");
  return `${parseInt(dia, 10)} ${nombresMes[mes]}`;
}
