// Conexión con la API de Spring Boot y manejo de la sesión del usuario.

// Dirección de la API. Se configura en el archivo .env con VITE_API_URL.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

// ---------------------------------------------------------------------------
// Sesión guardada en el dispositivo
// ---------------------------------------------------------------------------
// Se guarda el token de sesión (JWT) y los datos del usuario para que la sesión
// siga abierta al recargar la página o volver a abrir la app. El token vence a
// los 7 días (lo decide la API).
// Para la futura app de teléfono, solo hay que cambiar estas tres funciones
// para usar el almacenamiento seguro del teléfono (por ejemplo, con Capacitor).
const SESION_KEY = "rios_panama_sesion";

export function leerSesion() {
  try {
    const guardada = localStorage.getItem(SESION_KEY);
    const sesion = guardada ? JSON.parse(guardada) : null;
    return sesion && sesion.token && sesion.usuario ? sesion : null;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion) {
  localStorage.setItem(SESION_KEY, JSON.stringify(sesion));
}

export function borrarSesion() {
  localStorage.removeItem(SESION_KEY);
}

// ---------------------------------------------------------------------------
// Reglas de la contraseña (las mismas que revisa la API en AuthService.java)
// ---------------------------------------------------------------------------
export const reglasClave = [
  { id: "largo", texto: "Mínimo 6 caracteres", cumple: (c) => c.length >= 6 },
  { id: "mayuscula", texto: "Una letra mayúscula", cumple: (c) => /\p{Lu}/u.test(c) },
  { id: "numero", texto: "Un número", cumple: (c) => /\p{N}/u.test(c) },
  { id: "especial", texto: "Un carácter especial (! @ # $ . _ -)", cumple: (c) => /[^\p{L}\p{N}\s]/u.test(c) },
];

export function claveEsValida(clave) {
  return clave.length <= 64 && reglasClave.every((r) => r.cumple(clave));
}

// ---------------------------------------------------------------------------
// Llamadas a la API de autenticación
// ---------------------------------------------------------------------------

// Mensaje para cuando la API responde con un error que no trae su propio texto.
export function mensajeDeError(status) {
  if (status === 401) return "Tu sesión venció. Inicia sesión de nuevo.";
  if (status === 403) return "No tienes permiso para hacer esto.";
  if (status === 404) return "No encontramos lo que buscabas.";
  if (status === 413) return "El archivo es demasiado grande.";
  if (status === 429) return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  if (status >= 500) return "El servidor tuvo un problema. Inténtalo de nuevo en unos minutos.";
  return "No se pudo completar la solicitud. Revisa los datos e inténtalo de nuevo.";
}

// Hace la petición y, si falla, lanza un Error con el mensaje que manda la API
// (por ejemplo "Correo o contraseña incorrectos") y el código en error.status.
async function pedir(ruta, opciones = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${ruta}`, opciones);
  } catch {
    const error = new Error("No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.");
    error.status = 0;
    throw error;
  }
  const datos = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(datos?.mensaje || mensajeDeError(res.status));
    error.status = res.status;
    throw error;
  }
  return datos;
}

// Devuelve { token, usuario: { id, nombre, correo, rol } }.
export function registrar({ nombre, correo, clave }) {
  return pedir("/auth/registro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre, correo, clave }),
  });
}

// Devuelve { token, usuario: { id, nombre, correo, rol } }.
export function iniciarSesion({ correo, clave }) {
  return pedir("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, clave }),
  });
}

// Comprueba que el token guardado sigue siendo válido y devuelve el usuario.
export function obtenerUsuarioActual(token) {
  return pedir("/auth/yo", { headers: { Authorization: `Bearer ${token}` } });
}

// ---------------------------------------------------------------------------
// Fotos de los reportes
// ---------------------------------------------------------------------------

// Sube la foto (ya achicada en el teléfono) y devuelve { url, bytes, ancho, alto }.
// Requiere sesión. El reporte se crea después con ese "url".
export function subirFoto(blob, token) {
  const formulario = new FormData();
  formulario.append("foto", blob, "foto.jpg");
  return pedir("/fotos", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }, // sin Content-Type: el navegador lo pone con el formulario
    body: formulario,
  });
}

// ---------------------------------------------------------------------------
// Reportes: "Yo también" y estado (Escalar a autoridad / Marcar como atendido)
// ---------------------------------------------------------------------------

// Devuelve { reporteId, confirmaciones, confirmado }.
export function confirmarReporte(idReporte, token) {
  return pedir(`/reportes/${idReporte}/confirmacion`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function quitarConfirmacion(idReporte, token) {
  return pedir(`/reportes/${idReporte}/confirmacion`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Ids de los reportes que la persona con sesión ya confirmó.
export function obtenerMisConfirmaciones(token) {
  return pedir("/reportes/mis-confirmaciones", { headers: { Authorization: `Bearer ${token}` } });
}

// Cambia el estado de un reporte y devuelve el reporte actualizado.
// Ciudadano: solo "nuevo" -> "enviado a autoridad". ADMIN: cualquier cambio.
export function cambiarEstadoReporte(idReporte, estado, token) {
  return pedir(`/reportes/${idReporte}/estado`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ estado }),
  });
}

// Historial de cambios de estado: [{ estadoAnterior, estadoNuevo, usuarioNombre, creadoEn }].
// Con sesión, su autor también ve el historial de un reporte rechazado.
export function obtenerHistorialEstados(idReporte, token = null) {
  return pedir(`/reportes/${idReporte}/historial`, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
}

// "Mis reportes": los de la persona con sesión, incluidos los rechazados con su motivo (motivoRechazo).
export function obtenerMisReportes(token) {
  return pedir("/reportes/mios", { headers: { Authorization: `Bearer ${token}` } });
}

// Regla del foco crítico que configura el administrador: { minReportes, ventanaDias }.
export function obtenerReglaFoco() {
  return pedir("/configuracion/alertas");
}

// true si la API rechazó la acción porque la cuenta está suspendida (bloqueada por un administrador).
export function esCuentaSuspendida(error) {
  return error?.status === 403 && /suspendida/i.test(error.message || "");
}

// Ríos con foco crítico, calculados por la API: [{ rio, total }].
export function obtenerFocosCriticos() {
  return pedir("/rios/focos-criticos");
}

// ---------------------------------------------------------------------------
// Comunidad: un canal de conversación por río (el canal "General" usa el id 0)
// ---------------------------------------------------------------------------

// Id del canal de la API a partir de un canal recibido (rioId null = General).
export function idDeCanal(canal) {
  return canal?.rioId ?? 0;
}

// Lista de canales con su último mensaje, total y mensajes no leídos.
// vistos: { idCanal: idÚltimoMensajeVisto }. yo: id del usuario (opcional).
export function obtenerCanales(vistos = {}, yo = null) {
  const params = new URLSearchParams();
  const pares = Object.entries(vistos).map(([canal, id]) => `${canal}:${id}`);
  if (pares.length) params.set("vistos", pares.join(","));
  if (yo != null) params.set("yo", String(yo));
  const query = params.toString();
  return pedir(`/comunidad/canales${query ? `?${query}` : ""}`);
}

// Mensajes de un canal. Sin opciones: los 30 más recientes.
// { antesDe }: los 30 anteriores a ese mensaje. { despuesDe }: solo los nuevos.
export function obtenerMensajes(idCanal, { antesDe, despuesDe } = {}) {
  const params = new URLSearchParams();
  if (antesDe != null) params.set("antesDe", String(antesDe));
  if (despuesDe != null) params.set("despuesDe", String(despuesDe));
  const query = params.toString();
  return pedir(`/comunidad/canales/${idCanal}/mensajes${query ? `?${query}` : ""}`);
}

export function enviarMensaje(idCanal, texto, token) {
  return pedir(`/comunidad/canales/${idCanal}/mensajes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ texto }),
  });
}

export function borrarMensaje(idMensaje, token) {
  return pedir(`/comunidad/mensajes/${idMensaje}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function reportarMensaje(idMensaje, token) {
  return pedir(`/comunidad/mensajes/${idMensaje}/reportar`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}
