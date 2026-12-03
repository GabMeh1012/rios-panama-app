import { useCallback, useEffect, useState } from "react";
import { api } from "../apiAdmin";
import { useConfirmar } from "../../components/Confirmacion";
import { ESTADOS, descargar } from "../util";

// Ajustes: regla del foco crítico, administradores, cuentas bloqueadas y exportar reportes.
export default function Ajustes({ regla, rios, token, usuario, guardarRegla, manejarError, mostrarAviso, alSalir, alQuitarseElRol }) {
  return (
    <div className="adm-pagina">
      <header className="adm-cabecera">
        <div className="adm-cabecera-texto">
          <h1>Ajustes</h1>
          <p>Alertas, cuentas y datos</p>
        </div>
      </header>
      <div className="adm-cuerpo">
        <ReglaFoco regla={regla} guardarRegla={guardarRegla} />
        <Cuentas token={token} usuario={usuario} manejarError={manejarError} mostrarAviso={mostrarAviso} alQuitarseElRol={alQuitarseElRol} />
        <Exportar token={token} rios={rios} manejarError={manejarError} mostrarAviso={mostrarAviso} />
        <button type="button" className="adm-btn secundario peligro-borde" onClick={alSalir}>Cerrar sesión</button>
      </div>
    </div>
  );
}

function ReglaFoco({ regla, guardarRegla }) {
  const [min, setMin] = useState(String(regla.minReportes));
  const [dias, setDias] = useState(String(regla.ventanaDias));
  const [campanita, setCampanita] = useState(regla.campanita);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setMin(String(regla.minReportes));
    setDias(String(regla.ventanaDias));
    setCampanita(regla.campanita);
  }, [regla]);

  async function guardar(e) {
    e.preventDefault();
    const m = Number(min);
    const d = Number(dias);
    if (!Number.isInteger(m) || m < 1 || m > 50) return setError("El mínimo de reportes debe ser un número entero entre 1 y 50.");
    if (!Number.isInteger(d) || d < 1 || d > 365) return setError("Los días deben ser un número entero entre 1 y 365.");
    setError("");
    setGuardando(true);
    await guardarRegla({ minReportes: m, ventanaDias: d, campanita });
    setGuardando(false);
    return undefined;
  }

  return (
    <form className="adm-tarjeta" onSubmit={guardar} noValidate>
      <h2 className="adm-sec">Alerta de foco crítico</h2>
      <p className="adm-nota">
        Regla actual: {regla.minReportes} o más reportes activos (nuevos, en revisión o enviados a la autoridad) en los últimos {regla.ventanaDias} días.
        Se aplica también en la app ciudadana.
      </p>
      <div className="adm-dos">
        <div>
          <label className="adm-etiqueta" htmlFor="aj-min">Reportes mínimos</label>
          <input id="aj-min" className="adm-campo" type="number" min="1" max="50" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} />
        </div>
        <div>
          <label className="adm-etiqueta" htmlFor="aj-dias">Ventana (días)</label>
          <input id="aj-dias" className="adm-campo" type="number" min="1" max="365" inputMode="numeric" value={dias} onChange={(e) => setDias(e.target.value)} />
        </div>
      </div>
      <label className="adm-casilla-texto">
        <input type="checkbox" checked={campanita} onChange={(e) => setCampanita(e.target.checked)} />
        Mostrar las alertas en la campanita del panel
      </label>
      {error && <p className="adm-alerta" role="alert">{error}</p>}
      <button type="submit" className="adm-btn" disabled={guardando}>{guardando ? "Guardando…" : "Guardar ajustes"}</button>
    </form>
  );
}

// Administradores y cuentas bloqueadas. Una cuenta se busca por nombre o correo (debe existir en la app).
function Cuentas({ token, usuario, manejarError, mostrarAviso, alQuitarseElRol }) {
  const confirmar = useConfirmar();
  const [admins, setAdmins] = useState(null);
  const [bloqueadas, setBloqueadas] = useState(null);
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([api.usuarios(token, { admins: true }), api.usuarios(token, { bloqueados: true })]);
      setAdmins(a);
      setBloqueadas(b);
    } catch (e) {
      manejarError(e);
    }
  }, [token, manejarError]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function buscar(e) {
    e.preventDefault();
    if (!q.trim()) return;
    try {
      setResultados(await api.usuarios(token, { q: q.trim() }));
    } catch (err) {
      manejarError(err);
    }
  }

  async function accion(u, tipo) {
    const yo = u.id === usuario?.id;
    const textos = {
      darRol: { titulo: `¿Hacer administrador a ${u.nombre}?`, texto: "Podrá entrar a este panel y cambiar reportes, la regla del foco y las cuentas.", aceptar: "Dar el rol" },
      quitarRol: {
        titulo: yo ? "¿Quitarte el rol de administrador?" : `¿Quitar el rol de administrador a ${u.nombre}?`,
        texto: yo ? "Perderás el acceso a este panel en cuanto lo confirmes." : "Perderá el acceso al panel de inmediato. Su cuenta sigue funcionando en la app.",
        aceptar: "Quitar el rol",
        peligro: true,
      },
      bloquear: { titulo: `¿Bloquear la cuenta de ${u.nombre}?`, texto: "No podrá iniciar sesión ni crear, confirmar o escalar reportes, ni escribir en la Comunidad. Sus reportes se conservan.", aceptar: "Bloquear", peligro: true },
      desbloquear: { titulo: `¿Desbloquear la cuenta de ${u.nombre}?`, texto: "Podrá volver a iniciar sesión y usar la app.", aceptar: "Desbloquear" },
    }[tipo];
    if (!(await confirmar(textos))) return;
    setOcupado(true);
    try {
      if (tipo === "darRol") await api.cambiarRol(token, u.id, "ADMIN");
      if (tipo === "quitarRol") await api.cambiarRol(token, u.id, "CIUDADANO");
      if (tipo === "bloquear") await api.cambiarBloqueo(token, u.id, true);
      if (tipo === "desbloquear") await api.cambiarBloqueo(token, u.id, false);
      if (tipo === "quitarRol" && yo) {
        alQuitarseElRol();
        return;
      }
      mostrarAviso({ darRol: "Rol de administrador asignado", quitarRol: "Rol quitado", bloquear: "Cuenta bloqueada", desbloquear: "Cuenta desbloqueada" }[tipo]);
      await cargar();
      if (resultados) setResultados(await api.usuarios(token, { q: q.trim() }));
    } catch (e) {
      manejarError(e);
    } finally {
      setOcupado(false);
    }
  }

  const unicoAdmin = admins?.length === 1;
  const filaCuenta = (u, botones) => (
    <div className="adm-cuenta" key={u.id}>
      <span>
        <b>{u.nombre}{u.id === usuario?.id ? " (tú)" : ""}</b>
        <i>{u.correo} · {u.reportes} {u.reportes === 1 ? "reporte" : "reportes"}</i>
      </span>
      <span className="adm-acciones-fila">{botones}</span>
    </div>
  );
  const botonesDe = (u) => (
    <>
      {u.rol === "ADMIN" ? (
        <button type="button" className="adm-btn secundario chico" disabled={ocupado || unicoAdmin}
          title={unicoAdmin ? "Debe quedar al menos un administrador" : undefined} onClick={() => accion(u, "quitarRol")}>Quitar rol</button>
      ) : (
        !u.bloqueado && <button type="button" className="adm-btn secundario chico" disabled={ocupado} onClick={() => accion(u, "darRol")}>Hacer administrador</button>
      )}
      {u.rol !== "ADMIN" && (
        <button type="button" className={`adm-btn secundario chico${u.bloqueado ? "" : " peligro-borde"}`} disabled={ocupado}
          onClick={() => accion(u, u.bloqueado ? "desbloquear" : "bloquear")}>{u.bloqueado ? "Desbloquear" : "Bloquear"}</button>
      )}
    </>
  );

  return (
    <section className="adm-tarjeta">
      <h2 className="adm-sec">Administradores</h2>
      {admins === null ? <p className="adm-nota">Cargando…</p> : admins.map((u) => filaCuenta(u, botonesDe(u)))}
      {unicoAdmin && <p className="adm-nota">Debe quedar al menos un administrador: para quitar este rol, primero da el rol a otra cuenta.</p>}

      <h2 className="adm-sec" style={{ marginTop: 10 }}>Cuentas bloqueadas</h2>
      {bloqueadas === null ? <p className="adm-nota">Cargando…</p> : bloqueadas.length === 0 ? (
        <p className="adm-nota">No hay cuentas bloqueadas.</p>
      ) : bloqueadas.map((u) => filaCuenta(u, botonesDe(u)))}

      <form className="adm-buscar-cuenta" onSubmit={buscar}>
        <label className="adm-etiqueta" htmlFor="aj-buscar">Buscar una cuenta por nombre o correo</label>
        <div className="adm-acciones-fila">
          <input id="aj-buscar" className="adm-campo" type="search" value={q} maxLength={100} onChange={(e) => setQ(e.target.value)} placeholder="nombre o correo" />
          <button type="submit" className="adm-btn secundario">Buscar</button>
        </div>
      </form>
      {resultados && (resultados.length === 0 ? (
        <p className="adm-nota">Ninguna cuenta coincide. La persona debe crear primero su cuenta en la app.</p>
      ) : resultados.map((u) => filaCuenta(u, botonesDe(u))))}
    </section>
  );
}

function Exportar({ token, rios, manejarError, mostrarAviso }) {
  const [estado, setEstado] = useState("");
  const [rioId, setRioId] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [descargando, setDescargando] = useState(false);

  async function exportar() {
    if (desde && hasta && desde > hasta) {
      mostrarAviso("La fecha \"desde\" no puede ser posterior a \"hasta\".");
      return;
    }
    setDescargando(true);
    try {
      const { blob, nombre } = await api.csv(token, { estado, rioId, desde, hasta });
      descargar(blob, nombre);
    } catch (e) {
      manejarError(e);
    } finally {
      setDescargando(false);
    }
  }

  return (
    <section className="adm-tarjeta">
      <h2 className="adm-sec">Exportar reportes (CSV)</h2>
      <p className="adm-nota">Para informes o para compartir con una entidad. Se abre en Excel con tildes. No incluye correos.</p>
      <div className="adm-dos">
        <div>
          <label className="adm-etiqueta" htmlFor="csv-estado">Estado</label>
          <select id="csv-estado" className="adm-campo" value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
          </select>
        </div>
        <div>
          <label className="adm-etiqueta" htmlFor="csv-rio">Río</label>
          <select id="csv-rio" className="adm-campo" value={rioId} onChange={(e) => setRioId(e.target.value)}>
            <option value="">Todos</option>
            {[...rios].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className="adm-etiqueta" htmlFor="csv-desde">Desde</label>
          <input id="csv-desde" className="adm-campo" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div>
          <label className="adm-etiqueta" htmlFor="csv-hasta">Hasta</label>
          <input id="csv-hasta" className="adm-campo" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>
      </div>
      <button type="button" className="adm-btn secundario" disabled={descargando} onClick={exportar}>
        {descargando ? "Preparando…" : "Descargar CSV"}
      </button>
    </section>
  );
}
