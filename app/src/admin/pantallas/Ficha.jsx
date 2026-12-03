import { useEffect, useState } from "react";
import { api } from "../apiAdmin";
import { Icono, ICONOS, MapaAdmin, Barras, Cargando } from "../componentes";
import { ESTADO, SEVERIDAD, esActivo, mesCorto } from "../util";

// Ficha de un río (solo consulta): datos de la base y estadísticas reales de sus reportes.
export default function Ficha({ rioId, rios, reportes, focos, regla, token, alVolver, verReportes, alAbrir, manejarError }) {
  const [pestana, setPestana] = useState("datos");
  const [estadisticas, setEstadisticas] = useState(null);
  const rio = rios.find((r) => r.id === rioId);

  useEffect(() => {
    if (pestana !== "estadisticas" || rioId == null) return undefined;
    let vigente = true;
    setEstadisticas(null);
    api.estadisticas(token, rioId)
      .then((e) => vigente && setEstadisticas(e))
      .catch((e) => vigente && manejarError(e));
    return () => { vigente = false; };
  }, [pestana, rioId, token, manejarError]);

  if (!rio) {
    return (
      <div className="adm-pagina">
        <header className="adm-cabecera">
          <button type="button" className="adm-cabecera-btn" aria-label="Volver" onClick={alVolver}><Icono d={ICONOS.volver} /></button>
          <div className="adm-cabecera-texto"><h1>Río</h1></div>
        </header>
        <div className="adm-cuerpo"><Cargando texto="Cargando el río…" /></div>
      </div>
    );
  }

  const suyos = reportes.filter((r) => r.rioId === rio.id);
  const activos = suyos.filter((r) => esActivo(r, regla));
  const foco = focos.find((f) => f.rio === rio.nombre);
  const fila = (etiqueta, valor) => <div className="adm-fila"><span>{etiqueta}</span><span>{valor || "Sin dato"}</span></div>;

  return (
    <div className="adm-pagina">
      <header className="adm-cabecera">
        <button type="button" className="adm-cabecera-btn" aria-label="Volver" onClick={alVolver}><Icono d={ICONOS.volver} /></button>
        <div className="adm-cabecera-texto">
          <h1>{rio.nombre}</h1>
          <p>{pestana === "datos" ? `Fuente: ${rio.fuente || "sin fuente registrada"}` : "Estadísticas de los reportes"}</p>
        </div>
      </header>
      <div className="adm-cuerpo">
        <div className="adm-segmento" role="tablist">
          <button type="button" role="tab" aria-selected={pestana === "datos"} className={pestana === "datos" ? "activo" : ""} onClick={() => setPestana("datos")}>Datos</button>
          <button type="button" role="tab" aria-selected={pestana === "estadisticas"} className={pestana === "estadisticas" ? "activo" : ""} onClick={() => setPestana("estadisticas")}>Estadísticas</button>
        </div>

        {pestana === "datos" ? (
          <>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Cauce y reportes activos</h2>
              <MapaAdmin rios={[rio.nombre]} puntos={activos} encuadrar="rios" altura={220} alTocar={alAbrir} />
              <p className="adm-nota">Cauces: © colaboradores de OpenStreetMap (ODbL).</p>
            </section>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Información general</h2>
              {fila("Zona", rio.provincia)}
              {fila("Corregimiento de referencia", rio.corregimiento)}
              {fila("Cuenca", rio.cuenca)}
              {fila("Superficie", rio.superficie)}
              {fila("Longitud", rio.longitud)}
              {fila("Vertiente", rio.vertiente)}
              {fila("Uso principal", rio.usoPrincipal)}
              {fila("Fuente", rio.fuente)}
            </section>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Reportes de este río</h2>
              {fila("Activos", String(activos.length))}
              {fila("Total (sin rechazados)", String(suyos.filter((r) => r.estado !== "rechazado").length))}
              <div className="adm-fila">
                <span>Estado</span>
                <span className="adm-insignia" style={foco ? { background: "#fbe3e3", color: "#9b1c1c" } : { background: "#ddf3e4", color: "#1e6b3a" }}>
                  {foco ? "Foco crítico" : "Sin alerta"}
                </span>
              </div>
              <button type="button" className="adm-btn secundario" onClick={() => verReportes({ rioId: rio.id })}>Ver los reportes de este río</button>
            </section>
            <p className="adm-nota">Ficha de solo consulta: los datos del río no se editan desde el panel.</p>
          </>
        ) : !estadisticas ? (
          <Cargando texto="Calculando estadísticas…" />
        ) : estadisticas.total === 0 ? (
          <p className="adm-nota adm-centro">Este río todavía no tiene reportes (sin contar los rechazados).</p>
        ) : (
          <>
            <div className="adm-cifras">
              <div className="adm-cifra"><span>Reportes</span><b>{estadisticas.total}</b></div>
              <div className="adm-cifra"><span>Confirmaciones</span><b>{estadisticas.confirmaciones}</b></div>
              <div className="adm-cifra"><span>Activos</span><b>{activos.length}</b></div>
            </div>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Tendencia en los últimos 12 meses</h2>
              <div className="adm-columnas" role="img" aria-label={`Reportes por mes: ${estadisticas.porMes.map((m) => `${mesCorto(m.nombre)} ${m.total}`).join(", ")}`}>
                {estadisticas.porMes.map((m) => {
                  const max = Math.max(1, ...estadisticas.porMes.map((x) => x.total));
                  return (
                    <div className="adm-columna" key={m.nombre}>
                      <b>{m.total || ""}</b>
                      <span style={{ height: `${(m.total / max) * 80 + 2}px` }} />
                      <i>{mesCorto(m.nombre)}</i>
                    </div>
                  );
                })}
              </div>
              <p className="adm-nota">Reportes por mes (hora de Panamá).</p>
            </section>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Por tipo de contaminación</h2>
              <Barras filas={estadisticas.porTipo} />
              <p className="adm-nota">Un reporte puede tener varios tipos.</p>
            </section>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Por estado</h2>
              <Barras filas={Object.entries(estadisticas.porEstado).map(([k, v]) => ({ nombre: ESTADO[k]?.label ?? k, total: v }))} />
            </section>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Por severidad</h2>
              <Barras filas={Object.entries(estadisticas.porSeveridad).map(([k, v]) => ({ nombre: SEVERIDAD[k]?.label ?? k, total: v }))} />
            </section>
            <section className="adm-tarjeta">
              <h2 className="adm-sec">Marcas más vistas</h2>
              {estadisticas.marcas.length ? <Barras filas={estadisticas.marcas} /> : <p className="adm-nota">Ningún reporte de este río tiene marcas.</p>}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
