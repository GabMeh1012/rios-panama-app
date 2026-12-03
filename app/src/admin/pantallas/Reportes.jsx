import { useState } from "react";
import { Icono, ICONOS, TarjetaReporte, Cargando } from "../componentes";
import { ESTADOS, SEVERIDAD, SIN_RIO, esActivo, esAbierto, normalizar } from "../util";
import MotivoRechazo from "./MotivoRechazo";

const FILTROS_ESTADO = [
  ["todos", "Todos"],
  ["activos", "Activos"],
  ...ESTADOS.map((e) => [e.id, e.label]),
  ["sinrio", "Sin identificar"],
];
const ORDENES = [
  ["rec", "Recientes"],
  ["sev", "Severidad"],
  ["zona", "Zona"],
  ["conf", "Más confirmados"],
];
// Estados a los que se puede pasar un grupo de reportes (reabrir se hace uno por uno).
const DESTINOS_GRUPO = ESTADOS.filter((e) => e.id !== "nuevo");

// Lista de reportes: búsqueda sin tildes, filtros, orden y cambio de estado en grupo.
export default function Reportes({ reportes, cargando, rios, regla, filtros, setFiltros, alAbrir, seleccionadoId, cambiarEstados, mostrarAviso, actualizar }) {
  const [modoGrupo, setModoGrupo] = useState(false);
  const [marcados, setMarcados] = useState(() => new Set());
  const [destino, setDestino] = useState("atendido");
  const [pedirMotivo, setPedirMotivo] = useState(false);
  const [aplicando, setAplicando] = useState(false);
  const cambiar = (cambios) => setFiltros((f) => ({ ...f, ...cambios }));

  const texto = normalizar(filtros.q.trim());
  const rioDelFiltro = rios.find((r) => r.id === filtros.rioId);
  let lista = reportes.filter((r) => {
    if (filtros.estado === "activos" && !esActivo(r, regla)) return false;
    if (filtros.estado === "sinrio" && r.rio !== SIN_RIO) return false;
    if (!["todos", "activos", "sinrio"].includes(filtros.estado) && r.estado !== filtros.estado) return false;
    if (filtros.rioId != null && r.rioId !== filtros.rioId) return false;
    if (filtros.usuarioId != null && r.usuarioId !== filtros.usuarioId) return false;
    if (!texto) return true;
    return normalizar(`${r.rio} ${r.provincia} ${r.corregimiento} #${r.id} ${r.tipos?.join(" ")} ${r.autor ?? ""} ${r.descripcion ?? ""}`).includes(texto);
  });
  const porFecha = (a, b) => b.creadoEn.localeCompare(a.creadoEn);
  if (filtros.orden === "rec") lista = lista.sort(porFecha);
  if (filtros.orden === "sev") lista = lista.sort((a, b) => (SEVERIDAD[a.severidad]?.orden ?? 9) - (SEVERIDAD[b.severidad]?.orden ?? 9) || porFecha(a, b));
  if (filtros.orden === "zona") lista = lista.sort((a, b) => `${a.provincia} ${a.rio}`.localeCompare(`${b.provincia} ${b.rio}`, "es") || porFecha(a, b));
  if (filtros.orden === "conf") lista = lista.sort((a, b) => b.confirmaciones - a.confirmaciones || porFecha(a, b));

  const ids = [...marcados].filter((id) => lista.some((r) => r.id === id));
  // Cuántos de los marcados admiten el cambio: un reporte cerrado solo se reabre, uno por uno.
  const aplicables = ids.filter((id) => {
    const r = reportes.find((x) => x.id === id);
    return r && esAbierto(r.estado) && r.estado !== destino;
  }).length;

  function alternarModo() {
    setModoGrupo((m) => !m);
    setMarcados(new Set());
  }
  function marcar(r) {
    setMarcados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(r.id)) nuevo.delete(r.id);
      else nuevo.add(r.id);
      return nuevo;
    });
  }
  async function aplicar(motivo) {
    setAplicando(true);
    const ok = await cambiarEstados(ids, destino, motivo);
    setAplicando(false);
    setPedirMotivo(false);
    if (ok) {
      setMarcados(new Set());
      setModoGrupo(false);
    }
  }
  function alAplicar() {
    if (ids.length === 0) {
      mostrarAviso("Selecciona al menos un reporte.");
      return;
    }
    if (destino === "rechazado") setPedirMotivo(true);
    else aplicar(undefined);
  }

  return (
    <div className="adm-pagina">
      <header className="adm-cabecera">
        <div className="adm-cabecera-texto">
          <h1>Reportes</h1>
          <p>Revisa lo que envía la ciudadanía</p>
        </div>
        <button type="button" className="adm-cabecera-btn" aria-label="Actualizar reportes" onClick={actualizar}>
          <Icono d={ICONOS.actualizar} />
        </button>
        <button type="button" className={`adm-cabecera-btn${modoGrupo ? " activo" : ""}`} aria-pressed={modoGrupo}
          aria-label="Seleccionar varios reportes" onClick={alternarModo}>
          <Icono d={ICONOS.marcar} />
        </button>
      </header>

      <div className="adm-cuerpo">
        <label className="solo-lector" htmlFor="rp-buscar">Buscar reportes</label>
        <input id="rp-buscar" className="adm-campo" type="search" placeholder="Buscar por río, zona, número, tipo o autor"
          value={filtros.q} onChange={(e) => cambiar({ q: e.target.value })} />

        <div className="adm-chips" role="group" aria-label="Estado">
          {FILTROS_ESTADO.map(([id, label]) => (
            <button key={id} type="button" className={`adm-chip${filtros.estado === id ? " activo" : ""}`} aria-pressed={filtros.estado === id}
              onClick={() => cambiar({ estado: id })}>{label}</button>
          ))}
        </div>
        <div className="adm-chips" role="group" aria-label="Orden">
          <span className="adm-nota">Orden:</span>
          {ORDENES.map(([id, label]) => (
            <button key={id} type="button" className={`adm-chip${filtros.orden === id ? " activo" : ""}`} aria-pressed={filtros.orden === id}
              onClick={() => cambiar({ orden: id })}>{label}</button>
          ))}
        </div>
        {(rioDelFiltro || filtros.usuarioId != null) && (
          <div className="adm-chips">
            {rioDelFiltro && (
              <button type="button" className="adm-chip activo" onClick={() => cambiar({ rioId: null })} aria-label={`Quitar filtro: ${rioDelFiltro.nombre}`}>
                {rioDelFiltro.nombre} ✕
              </button>
            )}
            {filtros.usuarioId != null && (
              <button type="button" className="adm-chip activo" onClick={() => cambiar({ usuarioId: null, autor: null })} aria-label="Quitar filtro de autor">
                Autor: {filtros.autor ?? filtros.usuarioId} ✕
              </button>
            )}
          </div>
        )}

        {modoGrupo && (
          <div className="adm-grupo">
            <span className="adm-grupo-texto">
              {ids.length ? `${ids.length} seleccionado${ids.length === 1 ? "" : "s"}` : "Toca los reportes que quieras cambiar"}
            </span>
            <label className="solo-lector" htmlFor="rp-destino">Nuevo estado</label>
            <select id="rp-destino" className="adm-campo adm-select-corto" value={destino} onChange={(e) => setDestino(e.target.value)}>
              {DESTINOS_GRUPO.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
            </select>
            <button type="button" className="adm-btn" disabled={aplicando} onClick={alAplicar}>
              {aplicando ? "Aplicando…" : "Aplicar"}
            </button>
            {ids.length > 0 && aplicables < ids.length && (
              <p className="adm-nota" style={{ width: "100%" }}>
                {ids.length - aplicables} no cambiará{ids.length - aplicables === 1 ? "" : "n"}: ya está{ids.length - aplicables === 1 ? "" : "n"} en ese estado o cerrado{ids.length - aplicables === 1 ? "" : "s"} (atendido o rechazado; se reabren uno por uno).
              </p>
            )}
          </div>
        )}

        {cargando ? <Cargando texto="Cargando reportes…" /> : (
          <>
            <p className="adm-nota">{lista.length} {lista.length === 1 ? "reporte" : "reportes"}</p>
            {lista.length === 0 ? (
              <p className="adm-nota adm-centro">Ningún reporte coincide con la búsqueda o los filtros.</p>
            ) : (
              lista.map((r) => (
                <TarjetaReporte key={r.id} r={r} mostrarNumero seleccionable={modoGrupo} seleccionado={marcados.has(r.id)}
                  activo={r.id === seleccionadoId} alTocar={() => (modoGrupo ? marcar(r) : alAbrir(r))} />
              ))
            )}
          </>
        )}
      </div>

      {pedirMotivo && <MotivoRechazo cantidad={ids.length} alConfirmar={aplicar} alCerrar={() => setPedirMotivo(false)} />}
    </div>
  );
}
