import { useEffect, useState } from "react";
import { api } from "../apiAdmin";
import { useConfirmar } from "../../components/Confirmacion";
import { Foto, Icono, ICONOS, InsigniaEstado, InsigniaSeveridad, MapaAdmin } from "../componentes";
import { ESTADO, SEVERIDAD, SIN_RIO, esAbierto, fechaHora, distanciaAlRio, distanciaLegible } from "../util";
import MotivoRechazo from "./MotivoRechazo";

// Detalle de un reporte: todo lo que envió la persona, su ubicación, el río, el autor y el historial.
// En computadora se muestra al lado de la lista (lateral); en celular, como pantalla propia.
export default function Detalle({ reporte: r, rios, focos, token, cambiarEstado, asignarRio, cambiarBloqueo, verReportes,
  manejarError, alVolver, lateral, alCerrar, alAbrirRio }) {
  const confirmar = useConfirmar();
  const [historial, setHistorial] = useState(null);
  const [pedirMotivo, setPedirMotivo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [rioElegido, setRioElegido] = useState(r.rioId ?? "");

  useEffect(() => {
    setRioElegido(r.rioId ?? "");
  }, [r.id, r.rioId]);

  useEffect(() => {
    let vigente = true;
    setHistorial(null);
    api.historial(token, r.id)
      .then((h) => vigente && setHistorial(h))
      .catch((e) => { if (vigente) { setHistorial([]); manejarError(e); } });
    return () => { vigente = false; };
  }, [r.id, r.estado, token, manejarError]);

  const abierto = esAbierto(r.estado);
  const foco = focos.find((f) => f.rio === r.rio);
  const lat = Number(r.lat);
  const lng = Number(r.lng);
  // Ríos ordenados por cercanía al punto del reporte, para asignar o corregir el río.
  const riosCercanos = rios
    .map((x) => ({ ...x, distancia: distanciaAlRio(x.nombre, lat, lng) }))
    .sort((a, b) => a.distancia - b.distancia || a.nombre.localeCompare(b.nombre, "es"));
  const rioActual = rios.find((x) => x.id === r.rioId);

  async function hacer(estado, motivo) {
    if (ocupado) return;
    setOcupado(true);
    await cambiarEstado(r.id, estado, motivo);
    setOcupado(false);
    setPedirMotivo(false);
  }

  async function guardarRio() {
    const id = rioElegido === "" ? null : Number(rioElegido);
    const nombre = id == null ? SIN_RIO : rios.find((x) => x.id === id)?.nombre;
    const ok = await confirmar({
      titulo: id == null ? "¿Quitar el río de este reporte?" : `¿Asignar el reporte al ${nombre}?`,
      texto: id == null ? "Quedará como \"Punto sin identificar\" y dejará de contar para el foco de su río." : "Contará para el foco crítico de ese río y aparecerá en su ficha.",
      aceptar: "Guardar",
    });
    if (!ok) return;
    setOcupado(true);
    await asignarRio(r.id, id);
    setOcupado(false);
  }

  async function bloquear() {
    const bloquearla = !r.autorBloqueado;
    const ok = await confirmar({
      titulo: bloquearla ? `¿Bloquear la cuenta de ${r.autor}?` : `¿Desbloquear la cuenta de ${r.autor}?`,
      texto: bloquearla
        ? "No podrá iniciar sesión ni crear, confirmar o escalar reportes, ni escribir en la Comunidad. Sus reportes se conservan."
        : "Podrá volver a iniciar sesión y usar la app.",
      aceptar: bloquearla ? "Bloquear" : "Desbloquear",
      peligro: bloquearla,
    });
    if (!ok) return;
    setOcupado(true);
    await cambiarBloqueo(r.usuarioId, bloquearla);
    setOcupado(false);
  }

  const fila = (etiqueta, valor) => (
    <div className="adm-fila"><span>{etiqueta}</span><span>{valor}</span></div>
  );

  return (
    <div className={`adm-pagina${lateral ? " adm-lateral-detalle" : ""}`}>
      <header className="adm-cabecera">
        {!lateral && (
          <button type="button" className="adm-cabecera-btn" aria-label="Volver" onClick={alVolver}>
            <Icono d={ICONOS.volver} />
          </button>
        )}
        <div className="adm-cabecera-texto">
          <h1>Reporte #{r.id}</h1>
          <p>{r.rio}</p>
        </div>
        {lateral && (
          <button type="button" className="adm-cabecera-btn" aria-label="Cerrar el detalle" onClick={alCerrar}>✕</button>
        )}
      </header>

      <div className="adm-cuerpo">
        {r.foto ? (
          <a href={r.foto} target="_blank" rel="noopener noreferrer" className="adm-foto-enlace" aria-label={`Abrir la foto del reporte #${r.id}`}>
            <Foto src={r.foto} className="adm-foto" alt={`Foto del reporte #${r.id}`} textoSinFoto="No se pudo cargar la foto" />
          </a>
        ) : (
          <div className="adm-foto adm-sin-foto">Sin foto (reporte de ejemplo)</div>
        )}
        <div className="adm-insignias">
          <InsigniaSeveridad severidad={r.severidad} />
          <InsigniaEstado estado={r.estado} />
        </div>

        {r.estado === "rechazado" && r.motivoRechazo && (
          <p className="adm-alerta">Rechazado: {r.motivoRechazo}. No se muestra al público.</p>
        )}
        {foco && abierto && (
          <div className="adm-alerta-foco">
            <b>Alerta de foco crítico</b>
            <span>Este río acumula {foco.total} reportes activos.</span>
            <button type="button" className="adm-enlace" onClick={() => verReportes({ rioId: r.rioId, estado: "activos" })}>Ver los reportes activos del río</button>
          </div>
        )}

        <section className="adm-tarjeta">
          <h2 className="adm-sec">Lo que reportó la persona</h2>
          <p className="adm-descripcion">{r.descripcion || "Sin descripción."}</p>
          {fila("Tipos", r.tipos?.join(", ") || r.tipo)}
          {fila("Severidad", SEVERIDAD[r.severidad]?.label ?? r.severidad)}
          {fila("Marcas", r.marcas?.join(", ") || "Ninguna")}
          {fila("Confirmaciones", `${r.confirmaciones} ${r.confirmaciones === 1 ? "vecino" : "vecinos"}`)}
          {fila("Fecha y hora", fechaHora(r.creadoEn))}
          {fila("Zona", r.provincia)}
          {fila("Corregimiento de referencia", r.corregimiento)}
        </section>

        <section className="adm-tarjeta">
          <h2 className="adm-sec">Autor</h2>
          {r.usuarioId == null ? (
            <p className="adm-nota">Reporte sin autor (de ejemplo o de una cuenta eliminada).</p>
          ) : (
            <>
              <p className="adm-autor">
                <b>{r.autor}</b>
                {r.autorBloqueado && <span className="adm-insignia" style={{ background: "#fbe3e3", color: "#9b1c1c" }}>Cuenta bloqueada</span>}
              </p>
              <div className="adm-acciones-fila">
                <button type="button" className="adm-btn secundario" onClick={() => verReportes({ usuarioId: r.usuarioId, autor: r.autor })}>Ver sus reportes</button>
                <button type="button" className={`adm-btn secundario${r.autorBloqueado ? "" : " peligro-borde"}`} disabled={ocupado} onClick={bloquear}>
                  {r.autorBloqueado ? "Desbloquear cuenta" : "Bloquear cuenta"}
                </button>
              </div>
            </>
          )}
        </section>

        <section className="adm-tarjeta">
          <h2 className="adm-sec">Ubicación (GPS)</h2>
          <MapaAdmin puntos={[r]} rios={rioActual ? [rioActual.nombre] : riosCercanos.slice(0, 2).map((x) => x.nombre)} altura={190} />
          <p className="adm-nota">
            {lat.toFixed(5)}, {lng.toFixed(5)} ·{" "}
            <a href={`https://www.google.com/maps?q=${lat},${lng}`} target="_blank" rel="noopener noreferrer">Abrir en Google Maps</a>
          </p>
          <label className="adm-etiqueta" htmlFor={`rio-${r.id}`}>
            {r.rio === SIN_RIO ? "Asignar un río a este punto" : "Río del reporte"}
          </label>
          <select id={`rio-${r.id}`} className="adm-campo" value={rioElegido} onChange={(e) => setRioElegido(e.target.value)}>
            <option value="">{SIN_RIO}</option>
            {riosCercanos.map((x) => (
              <option key={x.id} value={x.id}>{x.nombre} · a {distanciaLegible(x.distancia)}</option>
            ))}
          </select>
          <p className="adm-nota">Ordenados por cercanía al punto. La app asigna el río solo si el cauce está a 500 m o menos.</p>
          <button type="button" className="adm-btn secundario" disabled={ocupado || String(rioElegido) === String(r.rioId ?? "")} onClick={guardarRio}>
            Guardar río
          </button>
          {rioActual && (
            <button type="button" className="adm-enlace" onClick={() => alAbrirRio(rioActual.id)}>Ver la ficha del {rioActual.nombre}</button>
          )}
        </section>

        <section className="adm-tarjeta">
          <h2 className="adm-sec">Historial del reporte</h2>
          <div className="adm-fila"><span>{fechaHora(r.creadoEn)}</span><span>Recibido desde la app ciudadana</span></div>
          {historial === null ? <p className="adm-nota">Cargando…</p> : [...historial].reverse().map((h, i) => (
            <div className="adm-fila" key={`${h.creadoEn}-${i}`}>
              <span>{fechaHora(h.creadoEn)}</span>
              <span>
                {ESTADO[h.estadoNuevo]?.label ?? h.estadoNuevo} · {h.usuarioNombre ?? "cuenta eliminada"}
                {h.motivo ? <span className="adm-motivo">Motivo: {h.motivo}</span> : null}
              </span>
            </div>
          ))}
        </section>
      </div>

      <footer className="adm-pie">
        {abierto ? (
          <>
            <button type="button" className="adm-btn secundario" disabled={ocupado} onClick={() => setPedirMotivo(true)}>Rechazar</button>
            {r.estado !== "en revisión" && (
              <button type="button" className="adm-btn secundario" disabled={ocupado} onClick={() => hacer("en revisión")}>En revisión</button>
            )}
            {r.estado !== "enviado a autoridad" && (
              <button type="button" className="adm-btn secundario" disabled={ocupado} onClick={() => hacer("enviado a autoridad")}>A la autoridad</button>
            )}
            <button type="button" className="adm-btn" disabled={ocupado} onClick={() => hacer("atendido")}>Atendido</button>
          </>
        ) : (
          <button type="button" className="adm-btn secundario" disabled={ocupado} onClick={() => hacer("nuevo")}>Reabrir reporte</button>
        )}
      </footer>

      {pedirMotivo && <MotivoRechazo alConfirmar={(m) => hacer("rechazado", m)} alCerrar={() => setPedirMotivo(false)} />}
    </div>
  );
}
