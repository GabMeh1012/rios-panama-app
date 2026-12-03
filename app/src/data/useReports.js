import { useEffect, useRef, useState } from "react";
import { seedReports } from "./seedReports";
import {
  API_URL,
  confirmarReporte,
  quitarConfirmacion,
  obtenerMisConfirmaciones,
  cambiarEstadoReporte,
  obtenerFocosCriticos,
  obtenerMisReportes,
  obtenerReglaFoco,
  subirFoto,
  mensajeDeError,
} from "./api";
import { dataUrlABlob } from "../utils/imagen";
import { diaPanama } from "../utils/fecha";

const PENDING_KEY = "rios_panama_pendientes"; // reportes creados sin conexión

// Datos del prototipo anterior (cuando todo vivía en localStorage). Ya no se usan.
// "rios_panama_confirmados": las confirmaciones ahora se guardan en la base de datos.
localStorage.removeItem("rios_panama_reports");
localStorage.removeItem("rios_panama_version_datos");
localStorage.removeItem("rios_panama_confirmados");

function leerLocal(clave) {
  try {
    const saved = localStorage.getItem(clave);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

// Estados de un reporte (los mismos de la API) y su nombre en pantalla.
export const etiquetaEstado = {
  nuevo: "Nuevo",
  "en revisión": "En revisión",
  "enviado a autoridad": "Enviado a la autoridad",
  atendido: "Atendido",
  rechazado: "Rechazado",
};
// Abiertos: los que cuentan como "activos" para el foco crítico.
const ESTADOS_ABIERTOS = new Set(["nuevo", "en revisión", "enviado a autoridad"]);

// Regla del foco crítico. La configura un administrador en el panel y la app la pide a
// la API al cargar los reportes; si la API no responde, se usan 3 reportes y 30 días.
const REGLA_POR_DEFECTO = { minReportes: 3, ventanaDias: 30 };
let reglaFoco = REGLA_POR_DEFECTO;

export function reglaFocoActual() {
  return reglaFoco;
}

// Un reporte es activo si sigue abierto (nuevo, en revisión o enviado a la autoridad)
// y es de hoy o de los N días anteriores (días de Panamá), igual que en la API.
export function esReporteActivo(r) {
  return ESTADOS_ABIERTOS.has(r.estado) && r.fecha >= diaPanama(reglaFoco.ventanaDias);
}

// Nombre que da la API a los reportes sin río. No es un río: no cuenta como foco crítico.
const SIN_RIO = "Punto sin identificar";

// Ríos con foco crítico: el mínimo de reportes activos sobre el mismo río.
// Es solo el RESPALDO para cuando la API no responde; lo normal es usar
// GET /api/rios/focos-criticos (ver cargarFocos en useReports).
export function riosConFocoCritico(reports) {
  const conteo = {};
  reports.filter((r) => r.rio !== SIN_RIO && esReporteActivo(r)).forEach((r) => {
    conteo[r.rio] = (conteo[r.rio] || 0) + 1;
  });
  return Object.entries(conteo)
    .filter(([, total]) => total >= reglaFoco.minReportes)
    .map(([rio, total]) => ({ rio, total }))
    .sort((a, b) => b.total - a.total || a.rio.localeCompare(b.rio, "es"));
}

// Error que indica que hace falta iniciar sesión (no hay token o ya venció).
function errorDeSesion() {
  const error = new Error("Tu sesión venció. Inicia sesión de nuevo.");
  error.status = 401;
  return error;
}

// Envía un reporte a la API (POST /api/reportes) con el token de sesión y
// devuelve el reporte creado. datos.fotoUrl es el enlace de la foto ya subida
// (obligatorio). Si el servidor responde con error, lanza un Error con la
// propiedad "status" y el mensaje de la API.
async function enviarReporte(datos, token) {
  if (!token) throw errorDeSesion();
  const res = await fetch(`${API_URL}/reportes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      lat: datos.lat,
      lng: datos.lng,
      rio: datos.rio,
      tipos: datos.tipos,
      marcas: datos.marcas,
      severidad: datos.severidad,
      descripcion: datos.descripcion,
      foto: datos.fotoUrl,
    }),
  });
  if (res.status === 401) throw errorDeSesion();
  if (!res.ok) {
    const cuerpo = await res.json().catch(() => null);
    const error = new Error(cuerpo?.mensaje || mensajeDeError(res.status));
    error.status = res.status;
    throw error;
  }
  return res.json();
}

// Sube la foto (si todavía no se subió) y luego crea el reporte.
// La foto puede venir como archivo (fotoBlob) o guardada en el teléfono (fotoDataUrl).
// Devuelve { creado, fotoUrl }. Si la foto ya se subió, no se vuelve a subir.
async function publicarReporte(datos, token) {
  if (!token) throw errorDeSesion();
  let fotoUrl = datos.fotoUrl;
  if (!fotoUrl) {
    const blob = datos.fotoBlob ?? (datos.fotoDataUrl ? await dataUrlABlob(datos.fotoDataUrl) : null);
    if (!blob) {
      const error = new Error("La foto del río es obligatoria.");
      error.status = 400;
      throw error;
    }
    try {
      fotoUrl = (await subirFoto(blob, token)).url;
    } catch (error) {
      if (error.status === 401) throw errorDeSesion();
      throw error;
    }
  }
  try {
    const creado = await enviarReporte({ ...datos, fotoUrl }, token);
    return { creado, fotoUrl };
  } catch (error) {
    error.fotoUrl = fotoUrl; // para no volver a subir la foto si se reintenta
    throw error;
  }
}

// Los errores 4xx son datos inválidos: reintentar no sirve. Excepción: el 401
// (sesión vencida) sí se puede reintentar después de iniciar sesión. Los demás
// (sin red, servidor caído, 5xx) también se reintentan más tarde.
function esErrorDeDatos(error) {
  return typeof error.status === "number" && error.status >= 400 && error.status < 500 && error.status !== 401;
}

// Este hook obtiene los reportes de la API de Spring Boot (PostgreSQL en
// Supabase). Si el servidor no responde, muestra los datos de ejemplo.
// Los reportes creados sin conexión se guardan en el navegador y se envían
// cuando vuelve la conexión (con la sesión de quien los creó).
// "sesion" es { token, usuario } o null si nadie inició sesión.
export function useReports(sesion) {
  const [reports, setReports] = useState([]);
  const [pendientes, setPendientes] = useState(() => leerLocal(PENDING_KEY));
  const [online, setOnline] = useState(navigator.onLine);
  const [servidorDisponible, setServidorDisponible] = useState(true);
  const sincronizando = useRef(false);
  // Focos críticos calculados por la API. null = no disponibles (se usa el respaldo).
  const [focosServidor, setFocosServidor] = useState(null);
  const pedidoFocos = useRef(0);
  // Ids de los reportes que la persona con sesión ya confirmó ("Yo también").
  // Vienen de la base de datos, así se ven igual en cualquier dispositivo.
  const [confirmados, setConfirmados] = useState([]);
  // Regla del foco crítico vigente (también queda en reglaFoco, que usan esReporteActivo y el respaldo).
  const [regla, setRegla] = useState(REGLA_POR_DEFECTO);
  // "Mis reportes" desde la API (incluye los rechazados con su motivo). null = no disponible:
  // entonces la app los filtra de la lista pública.
  const [misReportesServidor, setMisReportesServidor] = useState(null);

  const token = sesion?.token ?? null;
  const usuarioId = sesion?.usuario?.id ?? null;
  // Referencia a la sesión actual, para usarla dentro de funciones asíncronas.
  const sesionRef = useRef({ token, usuarioId });
  sesionRef.current = { token, usuarioId };

  // Al iniciar o cerrar sesión: qué reportes confirmó esta persona.
  useEffect(() => {
    if (!token) {
      setConfirmados([]);
      return;
    }
    obtenerMisConfirmaciones(token)
      .then((ids) => setConfirmados(ids))
      .catch(() => {
        // Sin servidor o sesión vencida: se queda vacío hasta la próxima vez.
      });
  }, [token]);

  // Pide a la API los ríos con foco crítico. Si falla, se calculan con los reportes cargados.
  async function cargarFocos() {
    const pedido = ++pedidoFocos.current;
    let focos = null;
    try {
      const respuesta = await obtenerFocosCriticos();
      if (Array.isArray(respuesta)) focos = respuesta;
    } catch {
      // Sin servidor: focos queda en null y se usa el respaldo.
    }
    // Si mientras tanto se hizo otro pedido más reciente, esta respuesta ya no sirve.
    if (pedido === pedidoFocos.current) setFocosServidor(focos);
  }

  // Pide la regla del foco que configuró el administrador. Si falla, se mantiene la que había.
  async function cargarRegla() {
    try {
      const r = await obtenerReglaFoco();
      if (Number.isInteger(r?.minReportes) && Number.isInteger(r?.ventanaDias)) {
        reglaFoco = { minReportes: r.minReportes, ventanaDias: r.ventanaDias };
        setRegla(reglaFoco); // vuelve a dibujar las pantallas con la regla nueva
      }
    } catch {
      // Sin servidor: se usa la regla anterior (al abrir la app, 3 reportes y 30 días).
    }
  }

  // "Mis reportes" de la persona con sesión, desde la API (con los rechazados y su motivo).
  async function cargarMisReportes() {
    const { token: tokenActual } = sesionRef.current;
    if (!tokenActual) {
      setMisReportesServidor(null);
      return;
    }
    try {
      const lista = await obtenerMisReportes(tokenActual);
      if (sesionRef.current.token === tokenActual) setMisReportesServidor(lista);
    } catch {
      setMisReportesServidor(null);
    }
  }

  useEffect(() => {
    cargarMisReportes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function cargarReportes() {
    cargarRegla();
    cargarFocos();
    try {
      const res = await fetch(`${API_URL}/reportes`);
      if (!res.ok) throw new Error(`El servidor respondió ${res.status}`);
      setReports(await res.json());
      setServidorDisponible(true);
    } catch {
      // Sin servidor: se conserva lo que ya se mostraba o, si no hay nada, los datos de ejemplo.
      setReports((prev) => (prev.length > 0 ? prev : seedReports));
      setServidorDisponible(false);
    }
  }

  function persistPendientes(next) {
    setPendientes(next);
    localStorage.setItem(PENDING_KEY, JSON.stringify(next));
  }

  // Envía a la API los reportes que quedaron guardados en este dispositivo.
  // Solo envía los del usuario que tiene la sesión abierta; los de otra persona
  // esperan a que esa persona inicie sesión.
  async function sincronizarPendientes() {
    // Evita enviar dos veces los mismos reportes si la función se llama a la vez
    // (por ejemplo, React ejecuta los efectos dos veces en modo desarrollo).
    if (sincronizando.current) return;
    const { token: tokenActual, usuarioId: idActual } = sesionRef.current;
    if (!tokenActual) return;
    const lista = leerLocal(PENDING_KEY);
    if (lista.length === 0) return;
    sincronizando.current = true;
    try {
      const sinEnviar = [];
      let sesionVencida = false;
      for (const datos of lista) {
        const esDeOtroUsuario = datos.usuarioId != null && datos.usuarioId !== idActual;
        if (esDeOtroUsuario || sesionVencida) {
          sinEnviar.push(datos);
          continue;
        }
        try {
          await publicarReporte(datos, tokenActual);
        } catch (error) {
          if (error.status === 401) sesionVencida = true;
          // Si la foto ya se subió, se guarda su enlace para no subirla otra vez.
          if (!esErrorDeDatos(error)) {
            sinEnviar.push(error.fotoUrl ? { ...datos, fotoUrl: error.fotoUrl, fotoDataUrl: undefined } : datos);
          }
        }
      }
      persistPendientes(sinEnviar);
      await cargarReportes();
    } finally {
      sincronizando.current = false;
    }
  }

  useEffect(() => {
    cargarReportes();

    function handleOnline() {
      setOnline(true);
    }
    function handleOffline() {
      setOnline(false);
    }
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al abrir la app, al volver la conexión y al iniciar sesión, se envían los pendientes.
  useEffect(() => {
    if (online && token) sincronizarPendientes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, token]);

  // Crea un reporte a nombre del usuario que inició sesión. Es asíncrono.
  // Devuelve el reporte creado, o { sinConexion: true } si quedó pendiente.
  // Si la sesión venció (401), guarda el reporte como pendiente y lanza el error
  // para que la app pida iniciar sesión otra vez; al entrar, se envía solo.
  // Si el servidor rechaza los datos (otro error 4xx), lanza el error.
  // datos.foto es la foto ya achicada en el teléfono: { blob, dataUrl } (ver utils/imagen.js).
  async function addReport(datos) {
    const { foto, ...formulario } = datos;
    if (!foto?.blob) {
      const error = new Error("La foto del río es obligatoria.");
      error.status = 400;
      throw error;
    }
    // Lo que se guarda en el teléfono si no se puede enviar ahora: la foto va
    // como texto (data URL, ~300 KB) para poder subirla después.
    let pendiente = { ...formulario, usuarioId, fotoDataUrl: foto.dataUrl };

    // Guarda en la cola de pendientes. Si el teléfono no tiene espacio, avisa.
    function guardarPendiente() {
      try {
        persistPendientes([pendiente, ...pendientes]);
      } catch {
        const error = new Error(
          "No hay espacio en el teléfono para guardar el reporte sin conexión. Inténtalo cuando tengas internet."
        );
        error.status = 507;
        throw error;
      }
    }

    if (navigator.onLine) {
      try {
        const { creado } = await publicarReporte({ ...formulario, fotoBlob: foto.blob }, token);
        setReports((prev) => [creado, ...prev]);
        setServidorDisponible(true);
        cargarFocos();
        cargarMisReportes();
        return creado;
      } catch (error) {
        if (error.fotoUrl) pendiente = { ...pendiente, fotoUrl: error.fotoUrl, fotoDataUrl: undefined };
        if (error.status === 401) {
          guardarPendiente();
          throw error;
        }
        if (esErrorDeDatos(error)) throw error;
        setServidorDisponible(false);
      }
    }

    // Sin conexión o servidor caído: se guarda en la cola de pendientes.
    guardarPendiente();
    return { ...formulario, sinConexion: true };
  }

  // Ríos con foco crítico: los de la API o, si no responde, el cálculo de respaldo.
  const riosCriticos = focosServidor ?? riosConFocoCritico(reports);

  function tieneFocoCritico(rio) {
    return riosCriticos.some((c) => c.rio === rio);
  }

  // "Escalar a la autoridad": pasa un reporte de "nuevo" a "enviado a autoridad" y devuelve el
  // reporte actualizado. Los demás cambios de estado se hacen en el panel de administración.
  // Si la API lo rechaza, lanza el error (con su mensaje).
  async function cambiarEstado(id, estado) {
    if (!token) throw errorDeSesion();
    const actualizado = await cambiarEstadoReporte(id, estado, token);
    const unir = (lista) => lista.map((r) => (r.id === id ? { ...r, ...actualizado, foto: r.foto ?? actualizado.foto } : r));
    setReports(unir);
    setMisReportesServidor((prev) => (prev ? unir(prev) : prev));
    cargarFocos();
    return actualizado;
  }

  // "Mis reportes": los de la API (con los rechazados) o, sin servidor, los de la lista pública.
  const misReportes =
    misReportesServidor ?? (usuarioId == null ? [] : reports.filter((r) => r.usuarioId != null && r.usuarioId === usuarioId));

  // Confirma (o retira la confirmación de) un reporte en la base de datos.
  // Devuelve { reporteId, confirmaciones, confirmado } con el total real.
  // Si la API lo rechaza (por ejemplo, es tu propio reporte), lanza el error.
  async function alternarConfirmacion(id) {
    if (!token) throw errorDeSesion();
    const yaConfirmado = confirmados.includes(id);
    const resultado = yaConfirmado ? await quitarConfirmacion(id, token) : await confirmarReporte(id, token);
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, confirmaciones: resultado.confirmaciones } : r)));
    setConfirmados((prev) =>
      resultado.confirmado ? [...new Set([...prev, id])] : prev.filter((c) => c !== id)
    );
    return resultado;
  }

  // Agrupa los reportes de un río en 6 bloques de 5 días (30 días en total),
  // para graficar la tendencia reciente. Se calcula con la fecha real
  // (día de Panamá), no con datos inventados.
  function tendenciaUltimos30Dias(rio) {
    const bloques = [];
    for (let i = 5; i >= 0; i--) {
      const inicioStr = diaPanama(i * 5 + 4);
      const finStr = diaPanama(i * 5);
      const total = reports.filter(
        (r) => r.rio === rio && r.fecha >= inicioStr && r.fecha <= finStr
      ).length;
      bloques.push({ inicio: inicioStr, fin: finStr, total });
    }
    return bloques;
  }

  return {
    reports,
    pendientes,
    online,
    servidorDisponible,
    addReport,
    riosCriticos,
    tieneFocoCritico,
    cambiarEstado,
    confirmados,
    alternarConfirmacion,
    tendenciaUltimos30Dias,
    regla, // { minReportes, ventanaDias } del foco crítico
    misReportes,
    cargarMisReportes,
  };
}
