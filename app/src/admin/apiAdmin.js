// Conexión del panel de administración con la API (rutas /api/admin/... y algunas públicas).
// Usa la misma dirección de la API que la app ciudadana (VITE_API_URL en el archivo .env).
import { API_URL, mensajeDeError } from "../data/api";

// La sesión del panel se guarda aparte de la de la app ciudadana, para no mezclarlas.
// "Mantener la sesión": en localStorage (sigue al cerrar el navegador) o en sessionStorage (se borra).
const CLAVE_SESION = "rios_panama_sesion_admin";

export function leerSesionAdmin() {
  try {
    const texto = localStorage.getItem(CLAVE_SESION) ?? sessionStorage.getItem(CLAVE_SESION);
    const sesion = texto ? JSON.parse(texto) : null;
    return sesion?.token && sesion?.usuario ? sesion : null;
  } catch {
    return null;
  }
}

export function guardarSesionAdmin(sesion, mantener) {
  try {
    const [usar, limpiar] = mantener ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
    usar.setItem(CLAVE_SESION, JSON.stringify(sesion));
    limpiar.removeItem(CLAVE_SESION);
  } catch {
    // Si el navegador no deja guardar, la sesión dura mientras la página esté abierta.
  }
}

export function borrarSesionAdmin() {
  try {
    localStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem(CLAVE_SESION);
  } catch {
    // Nada que borrar.
  }
}

// Hace la petición y, si falla, lanza un Error con el mensaje de la API y el código en error.status.
async function pedir(ruta, { token, metodo = "GET", cuerpo, crudo = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cuerpo !== undefined) headers["Content-Type"] = "application/json";
  const opciones = { method: metodo, headers };
  if (cuerpo !== undefined) opciones.body = JSON.stringify(cuerpo);
  let res;
  try {
    res = await fetch(`${API_URL}${ruta}`, opciones);
  } catch {
    const error = new Error("No se pudo conectar con el servidor. Revisa que la API esté encendida.");
    error.status = 0;
    throw error;
  }
  if (crudo && res.ok) return res;
  const datos = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(datos?.mensaje || mensajeDeError(res.status));
    error.status = res.status;
    throw error;
  }
  return datos;
}

const consulta = (parametros) => {
  const p = new URLSearchParams();
  Object.entries(parametros).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  });
  const texto = p.toString();
  return texto ? `?${texto}` : "";
};

export const api = {
  login: (correo, clave) => pedir("/auth/login", { metodo: "POST", cuerpo: { correo, clave } }),
  yo: (token) => pedir("/auth/yo", { token }),

  // Reportes (todos, incluidos los rechazados) y sus acciones.
  reportes: (token) => pedir("/admin/reportes", { token }),
  historial: (token, id) => pedir(`/admin/reportes/${id}/historial`, { token }),
  cambiarEstado: (token, id, estado, motivo) =>
    pedir(`/admin/reportes/${id}/estado`, { token, metodo: "PATCH", cuerpo: { estado, motivo } }),
  cambiarEstados: (token, ids, estado, motivo) =>
    pedir("/admin/reportes/estado", { token, metodo: "POST", cuerpo: { ids, estado, motivo } }),
  asignarRio: (token, id, rioId) => pedir(`/admin/reportes/${id}/rio`, { token, metodo: "PATCH", cuerpo: { rioId } }),

  // Ríos, focos y regla del foco crítico.
  rios: () => pedir("/rios"),
  focos: () => pedir("/rios/focos-criticos"),
  regla: () => pedir("/configuracion/alertas"),
  guardarRegla: (token, regla) => pedir("/admin/configuracion/alertas", { token, metodo: "PUT", cuerpo: regla }),
  estadisticas: (token, rioId) => pedir(`/admin/estadisticas${consulta({ rioId })}`, { token }),

  // Cuentas.
  usuarios: (token, { q, admins, bloqueados } = {}) =>
    pedir(`/admin/usuarios${consulta({ q, admins: admins || undefined, bloqueados: bloqueados || undefined })}`, { token }),
  cambiarRol: (token, id, rol) => pedir(`/admin/usuarios/${id}/rol`, { token, metodo: "PATCH", cuerpo: { rol } }),
  cambiarBloqueo: (token, id, bloqueado) =>
    pedir(`/admin/usuarios/${id}/bloqueo`, { token, metodo: "PATCH", cuerpo: { bloqueado } }),

  // CSV: devuelve el archivo y su nombre para descargarlo.
  csv: async (token, filtros) => {
    const res = await pedir(`/admin/reportes.csv${consulta(filtros)}`, { token, crudo: true });
    const nombre = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "")?.[1] || "reportes-rios-pty.csv";
    return { blob: await res.blob(), nombre };
  },
};
