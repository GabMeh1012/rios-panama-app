import { useState } from "react";
import { Icono, ICONOS, MapaAdmin, TarjetaReporte, Hoja, Cargando } from "../componentes";
import { esActivo } from "../util";

const HORAS_48 = 48 * 3600 * 1000;

// Resumen: cifras principales, mapa de reportes activos, focos críticos y reportes recientes.
export default function Resumen({ reportes, cargando, rios, focos, regla, alAbrir, alAbrirRio, verReportes, irRios, actualizar }) {
  const [zona, setZona] = useState("todas");
  const [alertas, setAlertas] = useState(false);

  const zonas = [...new Set(rios.map((r) => r.provincia).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const rioPorNombre = Object.fromEntries(rios.map((r) => [r.nombre, r]));
  const enZona = (provincia) => zona === "todas" || provincia === zona;

  const visibles = reportes.filter((r) => r.estado !== "rechazado" && enZona(r.provincia));
  const nuevos = visibles.filter((r) => Date.now() - Date.parse(r.creadoEn) <= HORAS_48);
  const activos = visibles.filter((r) => esActivo(r, regla));
  const focosZona = focos.filter((f) => enZona(rioPorNombre[f.rio]?.provincia));
  const riosActivos = new Set(activos.filter((r) => r.rioId != null).map((r) => r.rioId));
  const recientes = [...reportes].filter((r) => enZona(r.provincia)).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)).slice(0, 3);
  const verCampana = regla.campanita && focos.length > 0;

  return (
    <div className="adm-pagina">
      <header className="adm-cabecera">
        <div className="adm-cabecera-texto">
          <h1>Resumen</h1>
          <p>Activos: abiertos de los últimos {regla.ventanaDias} días</p>
        </div>
        <button type="button" className="adm-cabecera-btn" aria-label="Actualizar datos" onClick={actualizar}>
          <Icono d={ICONOS.actualizar} />
        </button>
        <button type="button" className="adm-cabecera-btn" aria-label={`Ver alertas (${verCampana ? focos.length : 0})`} onClick={() => setAlertas(true)}>
          <Icono d={ICONOS.campana} />
          {verCampana && <span className="adm-campana-numero">{focos.length}</span>}
        </button>
      </header>

      <div className="adm-cuerpo">
        <div className="adm-chips" role="group" aria-label="Zona">
          <button type="button" className={`adm-chip${zona === "todas" ? " activo" : ""}`} aria-pressed={zona === "todas"} onClick={() => setZona("todas")}>Todo el país</button>
          {zonas.map((z) => (
            <button key={z} type="button" className={`adm-chip${zona === z ? " activo" : ""}`} aria-pressed={zona === z} onClick={() => setZona(z)}>{z}</button>
          ))}
        </div>

        {cargando ? (
          <Cargando texto="Cargando reportes…" />
        ) : (
          <>
            <div className="adm-cifras">
              <button type="button" className="adm-cifra" onClick={() => verReportes({ orden: "rec" })}>
                <span>Reportes nuevos (48 h)</span><b>{nuevos.length}</b>
              </button>
              <button type="button" className="adm-cifra" onClick={() => verReportes({ estado: "activos" })}>
                <span>Activos</span><b>{activos.length}</b>
              </button>
              <button type="button" className="adm-cifra" onClick={() => irRios("foco")}>
                <span>Focos críticos</span><b>{focosZona.length}</b>
              </button>
              <button type="button" className="adm-cifra" onClick={() => irRios("todos")}>
                <span>Ríos con reportes activos</span><b>{riosActivos.size}</b>
              </button>
            </div>

            <section className="adm-tarjeta">
              <h2 className="adm-sec">Mapa de reportes activos</h2>
              <MapaAdmin puntos={activos} alTocar={alAbrir} altura={260} />
              <p className="adm-nota">Toca un punto para abrir el reporte. Rojo: crítico · ámbar: moderado · verde: leve.</p>
            </section>

            <h2 className="adm-sec">Focos críticos</h2>
            <p className="adm-nota">Regla actual: {regla.minReportes} o más reportes activos en los últimos {regla.ventanaDias} días.</p>
            {focosZona.length === 0 ? (
              <p className="adm-nota">No hay focos críticos en esta zona con la regla actual.</p>
            ) : (
              focosZona.map((f) => (
                <button key={f.rio} type="button" className="adm-item" style={{ borderLeftColor: "#c0392b" }}
                  onClick={() => rioPorNombre[f.rio] && alAbrirRio(rioPorNombre[f.rio].id)}>
                  <span className="adm-item-cuerpo">
                    <b>{f.rio}</b>
                    <i>{f.total} reportes activos · {rioPorNombre[f.rio]?.provincia ?? ""}</i>
                    <span className="adm-insignias"><span className="adm-insignia" style={{ background: "#fbe3e3", color: "#9b1c1c" }}>Foco crítico</span></span>
                  </span>
                </button>
              ))
            )}

            <h2 className="adm-sec">Reportes recientes</h2>
            {recientes.length === 0 ? <p className="adm-nota">Todavía no hay reportes en esta zona.</p> : recientes.map((r) => (
              <TarjetaReporte key={r.id} r={r} mostrarNumero alTocar={() => alAbrir(r)} />
            ))}
          </>
        )}
      </div>

      {alertas && (
        <Hoja titulo="Alertas de foco crítico" alCerrar={() => setAlertas(false)}>
          {!regla.campanita && <p className="adm-nota">La campanita está desactivada en Ajustes; aun así, estos son los focos actuales.</p>}
          {focos.length === 0 ? (
            <p className="adm-nota">No hay focos críticos ahora mismo.</p>
          ) : (
            focos.map((f) => (
              <button key={f.rio} type="button" className="adm-item" style={{ borderLeftColor: "#c0392b" }}
                onClick={() => { setAlertas(false); if (rioPorNombre[f.rio]) alAbrirRio(rioPorNombre[f.rio].id); }}>
                <span className="adm-item-cuerpo"><b>{f.rio}</b><i>{f.total} reportes activos</i></span>
              </button>
            ))
          )}
          <button type="button" className="adm-btn secundario" onClick={() => setAlertas(false)}>Cerrar</button>
        </Hoja>
      )}
    </div>
  );
}
