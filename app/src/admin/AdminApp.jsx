import { useCallback, useEffect, useRef, useState } from "react";
import { api, leerSesionAdmin, guardarSesionAdmin, borrarSesionAdmin } from "./apiAdmin";
import { Icono, ICONOS } from "./componentes";
import Login from "./pantallas/Login";
import Resumen from "./pantallas/Resumen";
import Reportes from "./pantallas/Reportes";
import Detalle from "./pantallas/Detalle";
import Rios from "./pantallas/Rios";
import Ficha from "./pantallas/Ficha";
import Ajustes from "./pantallas/Ajustes";

const PESTANAS = [
  { id: "resumen", label: "Resumen" },
  { id: "reportes", label: "Reportes" },
  { id: "rios", label: "Ríos" },
  { id: "ajustes", label: "Ajustes" },
];
const ANCHO_ESCRITORIO = 1000; // desde aquí: menú lateral y detalle junto a la lista
const REGLA_POR_DEFECTO = { minReportes: 3, ventanaDias: 30, campanita: true };
const FILTROS_INICIALES = { q: "", estado: "todos", orden: "rec", rioId: null, usuarioId: null, autor: null };

function useAncho() {
  const [ancho, setAncho] = useState(window.innerWidth);
  useEffect(() => {
    const alCambiar = () => setAncho(window.innerWidth);
    window.addEventListener("resize", alCambiar);
    return () => window.removeEventListener("resize", alCambiar);
  }, []);
  return ancho;
}

export default function AdminApp() {
  const [sesion, setSesion] = useState(leerSesionAdmin);
  const [avisoLogin, setAvisoLogin] = useState("");
  const [verificada, setVerificada] = useState(false); // se comprobó con la API que la cuenta sigue siendo administradora
  const [intento, setIntento] = useState(0); // "Reintentar" cuando la API no respondía
  const [reportes, setReportes] = useState(null); // null = cargando
  const [rios, setRios] = useState([]);
  const [focos, setFocos] = useState([]);
  const [regla, setRegla] = useState(REGLA_POR_DEFECTO);
  const [errorCarga, setErrorCarga] = useState("");
  const [vista, setVista] = useState({ pantalla: "resumen" });
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [aviso, setAviso] = useState("");
  const temporizador = useRef(null);
  const ancho = useAncho();
  const escritorio = ancho >= ANCHO_ESCRITORIO;
  const token = sesion?.token;

  const mostrarAviso = useCallback((texto) => {
    setAviso(texto);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setAviso(""), 3200);
  }, []);

  const salir = useCallback((mensaje = "") => {
    borrarSesionAdmin();
    setSesion(null);
    setVerificada(false);
    setReportes(null);
    setVista({ pantalla: "resumen" });
    setFiltros(FILTROS_INICIALES);
    setAvisoLogin(mensaje);
  }, []);

  // Sesión vencida (401) o sin permiso (403: ya no es administradora o la bloquearon): de vuelta al acceso.
  const manejarError = useCallback(
    (error) => {
      if (error.status === 401) salir("Tu sesión venció. Inicia sesión de nuevo.");
      else if (error.status === 403) salir(error.message);
      else mostrarAviso(error.message);
    },
    [salir, mostrarAviso]
  );

  const cargarFocos = useCallback(async () => {
    try {
      const [f, r] = await Promise.all([api.focos(), api.regla()]);
      setFocos(f);
      setRegla(r);
    } catch (e) {
      manejarError(e);
    }
  }, [manejarError]);

  const cargarReportes = useCallback(async () => {
    if (!token) return;
    try {
      setReportes(await api.reportes(token));
      setErrorCarga("");
    } catch (e) {
      if (e.status === 0) setErrorCarga(e.message);
      manejarError(e);
    }
  }, [token, manejarError]);

  const cargarTodo = useCallback(async () => {
    if (!token) return;
    try {
      setRios(await api.rios());
    } catch (e) {
      manejarError(e);
    }
    await Promise.all([cargarReportes(), cargarFocos()]);
  }, [token, cargarReportes, cargarFocos, manejarError]);

  // Al abrir con una sesión guardada: se comprueba en la API que siga siendo administradora.
  useEffect(() => {
    if (!token || verificada) return;
    api
      .yo(token)
      .then((u) => {
        if (u.rol !== "ADMIN") {
          salir("Esta cuenta ya no tiene acceso al panel.");
          return;
        }
        setSesion((s) => ({ ...s, usuario: u }));
        setVerificada(true);
      })
      .catch((e) => (e.status === 0 ? setErrorCarga(e.message) : manejarError(e)));
  }, [token, verificada, intento, salir, manejarError]);

  useEffect(() => {
    if (verificada) cargarTodo();
  }, [verificada, cargarTodo]);

  // Al volver a la pestaña del navegador se actualizan los datos (otro administrador pudo cambiarlos).
  useEffect(() => {
    if (!verificada) return undefined;
    const alVolver = () => {
      if (document.visibilityState === "visible") {
        cargarReportes();
        cargarFocos();
      }
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [verificada, cargarReportes, cargarFocos]);

  function entrar(nuevaSesion, mantener) {
    guardarSesionAdmin(nuevaSesion, mantener);
    setAvisoLogin("");
    setSesion(nuevaSesion);
    setVerificada(true);
  }

  // ----- Navegación -----
  // ir: abre una pantalla recordando de dónde se vino (la flecha ← vuelve ahí).
  function ir(pantalla, extra = {}) {
    setVista((actual) => ({ pantalla, ...extra, origen: ["detalle", "ficha"].includes(pantalla) ? actual : undefined }));
  }
  function irPestana(id) {
    setVista({ pantalla: id });
  }
  function volver() {
    setVista((actual) => actual.origen ?? { pantalla: "resumen" });
  }
  function verReportes(nuevos) {
    setFiltros({ ...FILTROS_INICIALES, ...nuevos });
    setVista({ pantalla: "reportes" });
  }
  function abrirReporte(r) {
    if (escritorio && vista.pantalla === "reportes") setVista((v) => ({ ...v, reporteId: r.id }));
    else ir("detalle", { reporteId: r.id });
  }

  // ----- Acciones (devuelven true si salieron bien) -----
  function reemplazar(actualizado) {
    setReportes((lista) => (lista ?? []).map((r) => (r.id === actualizado.id ? actualizado : r)));
  }

  async function cambiarEstado(id, estado, motivo) {
    try {
      reemplazar(await api.cambiarEstado(token, id, estado, motivo));
      cargarFocos();
      return true;
    } catch (e) {
      manejarError(e);
      return false;
    }
  }

  async function cambiarEstados(ids, estado, motivo) {
    try {
      const r = await api.cambiarEstados(token, ids, estado, motivo);
      await cargarReportes();
      cargarFocos();
      const omitidos = r.omitidos ? ` · ${r.omitidos} omitido${r.omitidos === 1 ? "" : "s"} (no admiten ese cambio)` : "";
      mostrarAviso(`${r.cambiados.length} reporte${r.cambiados.length === 1 ? "" : "s"} cambiado${r.cambiados.length === 1 ? "" : "s"}${omitidos}`);
      return true;
    } catch (e) {
      manejarError(e);
      return false;
    }
  }

  async function asignarRio(id, rioId) {
    try {
      reemplazar(await api.asignarRio(token, id, rioId));
      cargarFocos();
      mostrarAviso("Río guardado");
      return true;
    } catch (e) {
      manejarError(e);
      return false;
    }
  }

  async function cambiarBloqueo(usuarioId, bloquear) {
    try {
      await api.cambiarBloqueo(token, usuarioId, bloquear);
      await cargarReportes();
      mostrarAviso(bloquear ? "Cuenta bloqueada" : "Cuenta desbloqueada");
      return true;
    } catch (e) {
      manejarError(e);
      return false;
    }
  }

  async function guardarRegla(nueva) {
    try {
      setRegla(await api.guardarRegla(token, nueva));
      await cargarFocos();
      mostrarAviso("Regla guardada: los focos críticos se recalcularon");
      return true;
    } catch (e) {
      manejarError(e);
      return false;
    }
  }

  // ----- Pantallas -----
  if (!sesion) {
    return <Login aviso={avisoLogin} alEntrar={entrar} />;
  }
  if (!verificada) {
    return (
      <div className="adm-pantalla-completa">
        {errorCarga ? (
          <div className="adm-tarjeta adm-centro">
            <p>{errorCarga}</p>
            <button type="button" className="adm-btn" onClick={() => { setErrorCarga(""); setIntento((n) => n + 1); }}>Reintentar</button>
            <button type="button" className="adm-enlace" onClick={() => salir()}>Cerrar sesión</button>
          </div>
        ) : (
          <p className="adm-nota" role="status">Comprobando tu acceso…</p>
        )}
      </div>
    );
  }

  const comun = { reportes: reportes ?? [], cargando: reportes === null, rios, focos, regla, token };
  const reporteDe = (id) => (reportes ?? []).find((r) => r.id === id);
  const accionesReporte = { cambiarEstado, asignarRio, cambiarBloqueo, verReportes, manejarError, mostrarAviso };
  const enPestana = PESTANAS.some((p) => p.id === vista.pantalla);
  const pestanaActiva = enPestana ? vista.pantalla : vista.origen?.pantalla ?? "resumen";

  let contenido;
  if (vista.pantalla === "resumen") {
    contenido = (
      <Resumen {...comun} alAbrir={(r) => ir("detalle", { reporteId: r.id })} alAbrirRio={(id) => ir("ficha", { rioId: id })}
        verReportes={verReportes} irRios={(filtro) => setVista({ pantalla: "rios", filtro })} actualizar={cargarTodo} />
    );
  } else if (vista.pantalla === "reportes") {
    const seleccionado = escritorio && vista.reporteId ? reporteDe(vista.reporteId) : null;
    contenido = (
      <div className={seleccionado ? "adm-dividido" : undefined}>
        <Reportes {...comun} filtros={filtros} setFiltros={setFiltros} alAbrir={abrirReporte} seleccionadoId={seleccionado?.id}
          cambiarEstados={cambiarEstados} mostrarAviso={mostrarAviso} actualizar={cargarReportes} />
        {seleccionado && (
          <Detalle {...comun} reporte={seleccionado} {...accionesReporte} lateral alCerrar={() => setVista({ pantalla: "reportes" })}
            alAbrirRio={(id) => ir("ficha", { rioId: id })} />
        )}
      </div>
    );
  } else if (vista.pantalla === "detalle") {
    const r = reporteDe(vista.reporteId);
    contenido = r ? (
      <Detalle {...comun} reporte={r} {...accionesReporte} alVolver={volver} alAbrirRio={(id) => ir("ficha", { rioId: id })} />
    ) : (
      <div className="adm-pagina"><p className="adm-nota">{reportes === null ? "Cargando…" : "Ese reporte ya no existe."}</p></div>
    );
  } else if (vista.pantalla === "rios") {
    contenido = <Rios {...comun} filtroInicial={vista.filtro} alAbrirRio={(id) => ir("ficha", { rioId: id })} />;
  } else if (vista.pantalla === "ficha") {
    contenido = (
      <Ficha {...comun} rioId={vista.rioId} alVolver={volver} verReportes={verReportes}
        alAbrir={(r) => ir("detalle", { reporteId: r.id })} manejarError={manejarError} />
    );
  } else {
    contenido = (
      <Ajustes {...comun} usuario={sesion.usuario} guardarRegla={guardarRegla} manejarError={manejarError}
        mostrarAviso={mostrarAviso} alSalir={() => salir()} alQuitarseElRol={() => salir("Dejaste de ser administradora o administrador. Ya no tienes acceso al panel.")} />
    );
  }

  return (
    <div className={`adm${escritorio ? " escritorio" : ""}`}>
      {escritorio && (
        <aside className="adm-lateral" aria-label="Secciones del panel">
          <div className="adm-marca">Ríos PTY<span>Panel de administración</span></div>
          {PESTANAS.map((p) => (
            <button key={p.id} type="button" className={`adm-lateral-btn${pestanaActiva === p.id ? " activo" : ""}`}
              aria-current={pestanaActiva === p.id ? "page" : undefined} onClick={() => irPestana(p.id)}>
              <Icono d={ICONOS[p.id]} />
              {p.label}
            </button>
          ))}
          <p className="adm-lateral-usuario">{sesion.usuario?.nombre}</p>
        </aside>
      )}
      <main className="adm-principal">
        {errorCarga && <p className="adm-error-conexion" role="alert">{errorCarga}</p>}
        {contenido}
      </main>
      {!escritorio && enPestana && (
        <nav className="adm-nav" aria-label="Secciones del panel">
          {PESTANAS.map((p) => (
            <button key={p.id} type="button" className={`adm-nav-btn${pestanaActiva === p.id ? " activo" : ""}`}
              aria-current={pestanaActiva === p.id ? "page" : undefined} onClick={() => irPestana(p.id)}>
              <Icono d={ICONOS[p.id]} />
              {p.label}
            </button>
          ))}
        </nav>
      )}
      {aviso && <div className="adm-aviso" role="status">{aviso}</div>}
    </div>
  );
}
