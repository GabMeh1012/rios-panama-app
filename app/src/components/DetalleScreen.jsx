import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from "react-leaflet";
import { riosTrazos, COLOR_RIO } from "../data/riosTrazos";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import { getInfoGeneral, FUENTE_INFO_GENERAL } from "../data/riosInfo";
import { tiposContaminacion } from "../data/seedReports";
import { obtenerHistorialEstados } from "../data/api";
import { esReporteActivo, etiquetaEstado } from "../data/useReports";

// Color del punto de cada cambio en el historial del estado.
const colorHistorial = { atendido: "var(--leve)", rechazado: "var(--critico)", "en revisión": "var(--moderado)" };
import TipoIcon from "./TipoIcon";
import { useConfirmar } from "./Confirmacion";
import { formatearFechaRelativa, etiquetaDia, horaCorta } from "../utils/fecha";
import "../comunidad.css";

const labelSeveridad = { critico: "Crítico", moderado: "Moderado", leve: "Leve" };
const colorPorSeveridad = { critico: "#d64545", moderado: "#e0a52c", leve: "#2f9e63" };

// Genera un color "de firma" propio de cada río (siempre el mismo para el
// mismo nombre), para que la portada del detalle se sienta distinta de río
// en río aunque todavía no haya una foto real. No es un dato inventado: es
// solo una paleta derivada matemáticamente del nombre real del río.
function hashCadena(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function temaDelRio(nombreRio) {
  const hue = hashCadena(nombreRio) % 360;
  return {
    deep: `hsl(${hue}, 40%, 20%)`,
    mid: `hsl(${(hue + 35) % 360}, 46%, 36%)`,
  };
}

// Color fijo de cada contaminante en la gráfica de "Contaminantes más
// comunes": el color acompaña al contaminante (no a su posición), así un mismo
// tipo se ve igual en todos los ríos. No se usa rojo porque en la app el rojo
// significa "crítico". Los tipos menos frecuentes comparten un gris neutro.
const colorPorContaminante = {
  "Plásticos de un solo uso": "#2a78d6",
  "Contaminación industrial": "#eb6834",
  "Aceites e hidrocarburos": "#1baf7a",
  "Basura doméstica": "#eda100",
  "Sedimentos / tierra removida": "#e87ba4",
  "Químicos agrícolas": "#008300",
  "Aguas negras": "#4a3aa7",
};
const COLOR_OTROS = "#898781";

// Tendencia: un solo tono de azul (es una sola medida en el tiempo), con el
// bloque más reciente en un azul más oscuro para destacarlo.
const COLOR_TENDENCIA = "#6da7ec";
const COLOR_TENDENCIA_ACTUAL = "#184f95";

// Para mostrar el ícono de cada tipo de contaminación a partir de su nombre.
const idPorTipo = Object.fromEntries(tiposContaminacion.map((t) => [t.label, t.id]));

// Botón que abre el canal de conversación de este río en la Comunidad.
// canal: el resumen del canal (total, no leídos, último mensaje) o null si no existe.
function AccesoChat({ canal, onAbrirChat }) {
  if (!canal || !onAbrirChat) return null;
  const total = canal.total ?? 0;
  const detalle = canal.ultimo
    ? `${total} ${total === 1 ? "mensaje" : "mensajes"} · último: "${canal.ultimo.texto}"`
    : "Aún no hay mensajes · sé el primero";
  return (
    <button type="button" className="com-acceso" onClick={() => onAbrirChat(canal)}>
      <span className="com-acceso-icono">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.8 7L4 20.5l1.5-4.6A8 8 0 1 1 21 12z" />
        </svg>
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 14.5, fontWeight: 700 }}>Conversación del río</span>
        <span className="com-acceso-sub">{detalle}</span>
      </span>
      {canal.noLeidos > 0 && (
        <span className="com-acceso-badge" aria-label={`${canal.noLeidos} mensajes sin leer`}>
          {canal.noLeidos > 99 ? "99+" : canal.noLeidos}
        </span>
      )}
    </button>
  );
}

// Ficha de un río que todavía no tiene reportes (se abre desde la pestaña
// "Ríos"): muestra su cauce y su información general, e invita a reportar.
function FichaSinReportes({ rio, onNuevoReporte, canal, onAbrirChat }) {
  const tema = temaDelRio(rio.rio);
  const infoGeneral = getInfoGeneral(rio);
  const trazo = riosTrazos[rio.rio];

  return (
    <div className="screen">
      <div className="detail-hero" style={{ background: `linear-gradient(135deg, ${tema.deep}, ${tema.mid} 75%)` }}>
        <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="detail-hero-waves" aria-hidden="true">
          <path d="M0 120Q100 90 200 115T400 100V200H0Z" fill="#fff" opacity="0.08" />
          <path d="M0 150Q100 125 200 145T400 130V200H0Z" fill="#fff" opacity="0.1" />
          <path d="M0 176Q100 156 200 171T400 160V200H0Z" fill="#fff" opacity="0.14" />
        </svg>
        <div className="detail-hero-scrim" />
        <div className="detail-hero-text">
          <span className="logo-type detail-hero-title">{rio.rio}</span>
          <div className="detail-hero-tags">
            <span className="detail-hero-tipo">Sin reportes</span>
          </div>
        </div>
      </div>

      <div className="detail-body">
        <p className="detail-meta" style={{ marginTop: 0 }}>{rio.provincia}</p>
        <div className="detail-desc">
          Aún no hay reportes de la comunidad para este río. Si ves contaminación en alguno de sus tramos, sé el
          primero en reportarla.
        </div>
        <button className="submit-btn" onClick={onNuevoReporte}>Reportar este río</button>
        <AccesoChat canal={canal} onAbrirChat={onAbrirChat} />
      </div>

      <div className="section-title">Información adicional</div>
      {infoGeneral && !infoGeneral.porUbicacion ? (
        <div className="info-card">
          <dl style={{ margin: 0 }}>
            <dt>Cuenca hidrográfica</dt>
            <dd>{infoGeneral.cuenca}</dd>
            <dt>Superficie de la cuenca</dt>
            <dd>{infoGeneral.superficie}</dd>
            <dt>Longitud del río principal</dt>
            <dd>{infoGeneral.longitud}</dd>
            <dt>Vertiente</dt>
            <dd>{infoGeneral.vertiente}</dd>
            <dt>Uso principal</dt>
            <dd>{infoGeneral.usoPrincipal}</dd>
          </dl>
          <p style={{ fontSize: 10.5, color: "var(--text-secondary)", margin: "10px 0 0" }}>
            Fuente: {infoGeneral.fuente ?? FUENTE_INFO_GENERAL}.
          </p>
        </div>
      ) : (
        <p style={{ margin: "0 16px 18px", fontSize: 12, color: "var(--text-secondary)" }}>
          Aún no tenemos información general verificada para este río.
        </p>
      )}

      <div className="section-title">Ubicación del río</div>
      <div className="info-card" style={{ padding: 10 }}>
        <div style={{ borderRadius: 10, overflow: "hidden", height: 170 }}>
          <MapContainer center={[rio.lat, rio.lng]} zoom={10} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
            <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {trazo && <Polyline positions={trazo} pathOptions={{ color: COLOR_RIO, weight: 4, opacity: 0.85 }} />}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}

export default function DetalleScreen(props) {
  if (props.report.sinReportes) {
    return (
      <FichaSinReportes
        rio={props.report}
        onNuevoReporte={props.onNuevoReporte}
        canal={props.canal}
        onAbrirChat={props.onAbrirChat}
      />
    );
  }
  return <DetalleConReportes {...props} />;
}

function DetalleConReportes({ report, reports, focoCritico, tendencia, usuario, token, regla, onCambiarEstado, confirmado, onConfirmar, canal, onAbrirChat }) {
  const tema = temaDelRio(report.rio);
  const pedirConfirmacion = useConfirmar();
  const [copiado, setCopiado] = useState(false);
  const [avisoConfirmacion, setAvisoConfirmacion] = useState(""); // error de "Yo también"
  const [avisoEstado, setAvisoEstado] = useState(""); // error al escalar a la autoridad
  const [guardando, setGuardando] = useState(false);
  const [historial, setHistorial] = useState([]);

  const esMiReporte = usuario != null && report.usuarioId != null && report.usuarioId === usuario.id;
  // Un reporte rechazado solo lo ve su autor (desde "Mis reportes"), con el motivo.
  const rechazado = report.estado === "rechazado";
  const ventanaDias = regla?.ventanaDias ?? 30;
  // Los reportes de ejemplo sin servidor tienen ids de texto: no existen en la base.
  const enLaBase = typeof report.id === "number";

  // Historial de cambios de estado (quién lo envió a la autoridad, quién lo revisó…). Con la
  // sesión, su autor también ve el de un reporte rechazado.
  function cargarHistorial() {
    if (!enLaBase) return;
    obtenerHistorialEstados(report.id, token)
      .then(setHistorial)
      .catch(() => setHistorial([]));
  }

  useEffect(() => {
    setAvisoConfirmacion("");
    setAvisoEstado("");
    cargarHistorial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report.id, report.estado]);

  async function confirmar() {
    if (guardando) return;
    setGuardando(true);
    setAvisoConfirmacion((await onConfirmar(report.id)) || "");
    setGuardando(false);
  }

  // "Escalar a autoridad". Los demás cambios de estado se hacen en el panel de administración.
  async function escalar() {
    if (guardando) return;
    const pregunta = {
      titulo: "¿Enviar este reporte a la autoridad?",
      texto: "Autoridad: MiAmbiente / ANAM. Quedará registrado con tu nombre.",
      aceptar: "Enviar",
    };
    if (usuario && !(await pedirConfirmacion(pregunta))) return;
    setGuardando(true);
    const error = await onCambiarEstado(report.id, "enviado a autoridad");
    setAvisoEstado(error || "");
    if (!error) cargarHistorial();
    setGuardando(false);
  }

  const tiposDelReporte = report.tipos && report.tipos.length ? report.tipos : [report.tipo];
  const coordsTexto = `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`;

  function copiarCoordenadas() {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(coordsTexto).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    });
  }

  // Todos los reportes de este mismo río (cada uno puede ser un tramo distinto),
  // ordenados del más reciente al más antiguo.
  // Si la lista se actualizó y ya no trae reportes de este río, se usa el que se está viendo.
  const encontrados = reports.filter((r) => r.rio === report.rio);
  const delMismoRio = (encontrados.length > 0 ? encontrados : [report]).sort((a, b) =>
    b.fecha.localeCompare(a.fecha)
  );
  const fechaMasReciente = delMismoRio[0].fecha;
  // Activos: sin atender y de los últimos 30 días (la misma regla que el foco crítico).
  const activosDelRio = delMismoRio.filter(esReporteActivo).length;

  const maxTotal = Math.max(1, ...tendencia.map((t) => t.total));
  const totalTendencia = tendencia.reduce((a, t) => a + t.total, 0);

  // Dirección de la tendencia: compara la primera mitad de los últimos 30
  // días contra la segunda mitad (más estable que comparar solo dos bloques).
  let tendenciaTexto = "Sin datos suficientes";
  let tendenciaColor = "var(--text-secondary)";
  if (totalTendencia > 0) {
    const mitad = Math.floor(tendencia.length / 2);
    const primeraMitad = tendencia.slice(0, mitad).reduce((a, t) => a + t.total, 0);
    const segundaMitad = tendencia.slice(mitad).reduce((a, t) => a + t.total, 0);
    if (segundaMitad > primeraMitad) {
      tendenciaTexto = "↑ Empeorando";
      tendenciaColor = "var(--critico)";
    } else if (segundaMitad < primeraMitad) {
      tendenciaTexto = "↓ Mejorando";
      tendenciaColor = "var(--leve)";
    } else {
      tendenciaTexto = "→ Estable";
      tendenciaColor = "var(--moderado)";
    }
  }

  // Contaminantes más comunes reportados en este río, calculado a partir de
  // los datos reales de los reportes (no son cifras inventadas). Las "marcas
  // observadas" se incluyen como una categoría más, junto a los tipos de
  // contaminación, tal como se pidió para esta pantalla.
  const conteoTipos = {};
  delMismoRio.forEach((r) => {
    const lista = r.tipos && r.tipos.length ? r.tipos : [r.tipo];
    lista.forEach((t) => {
      conteoTipos[t] = (conteoTipos[t] || 0) + 1;
    });
  });
  const reportesConMarcas = delMismoRio.filter((r) => r.marcas && r.marcas.length > 0).length;

  const categorias = Object.entries(conteoTipos).map(([label, cant]) => ({ label, cant }));
  if (reportesConMarcas > 0) {
    categorias.push({ label: "Marcas / envases identificados", cant: reportesConMarcas });
  }
  const totalCategorias = categorias.reduce((a, c) => a + c.cant, 0) || 1;
  const categoriasOrdenadas = categorias.sort((a, b) => b.cant - a.cant).slice(0, 4);

  // Marcas observadas en todos los reportes de este río, para el pie de nota.
  const conteoMarcas = {};
  delMismoRio.forEach((r) => {
    (r.marcas || []).forEach((m) => {
      conteoMarcas[m] = (conteoMarcas[m] || 0) + 1;
    });
  });
  const marcasOrdenadas = Object.entries(conteoMarcas).sort(([, a], [, b]) => b - a);

  // Fotos reales subidas para este río (si nadie ha subido foto todavía, se
  // muestra un estado vacío en vez de inventar imágenes de relleno).
  const fotos = delMismoRio.filter((r) => r.foto).map((r) => ({ id: r.id, foto: r.foto }));

  // Información GENERAL del río (cuenca, longitud, uso, inspección oficial) —
  // no se calcula a partir de los reportes, es un dato propio del río.
  const infoGeneral = getInfoGeneral(report);

  // Cauce del río para el mapa de abajo (si el nombre no está registrado, el
  // del río conocido más cercano por ubicación).
  const trazoDelRio = riosTrazos[report.rio] || (infoGeneral && riosTrazos[infoGeneral.rio]);

  return (
    <div className="screen">
      {/* Portada del río: foto real si existe, o si no, un color "de firma"
          propio de ese río (siempre el mismo para el mismo nombre) con una
          textura de olas, para que cada río se sienta distinto de un
          vistazo aunque todavía no tenga fotos. */}
      <div
        className="detail-hero"
        style={
          report.foto
            ? { backgroundImage: `url(${report.foto})`, backgroundSize: "cover", backgroundPosition: "center" }
            : { background: `linear-gradient(135deg, ${tema.deep}, ${tema.mid} 75%)` }
        }
      >
        {!report.foto && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="detail-hero-waves" aria-hidden="true">
            <path d="M0 120Q100 90 200 115T400 100V200H0Z" fill="#fff" opacity="0.08" />
            <path d="M0 150Q100 125 200 145T400 130V200H0Z" fill="#fff" opacity="0.1" />
            <path d="M0 176Q100 156 200 171T400 160V200H0Z" fill="#fff" opacity="0.14" />
          </svg>
        )}
        <div className="detail-hero-scrim" />
        <div className="detail-hero-text">
          <span className="logo-type detail-hero-title">{report.rio}</span>
          <div className="detail-hero-tags">
            <span className={`badge ${report.severidad}`}>{labelSeveridad[report.severidad]}</span>
            <span className="detail-hero-tipo">{report.tipos ? report.tipos.join(", ") : report.tipo}</span>
          </div>
        </div>
      </div>
      <div className="detail-body">
        <p className="detail-meta" style={{ marginTop: 0 }}>
          {report.provincia} · {report.fecha} · estado: {etiquetaEstado[report.estado] ?? report.estado}
        </p>

        <div className="detail-desc">{report.descripcion}</div>

        {rechazado && (
          <div role="status" style={{ background: "#fbe3e3", color: "#9b1c1c", borderRadius: 12, padding: "10px 12px", margin: "0 0 12px", fontSize: 13 }}>
            <b style={{ display: "block" }}>Este reporte fue rechazado</b>
            {report.motivoRechazo ? `Motivo: ${report.motivoRechazo}. ` : ""}
            Solo tú lo ves: no aparece en el mapa ni en las listas.
          </div>
        )}

        {/* Confirmación de vecinos ("Yo también"): se guarda en la base de datos,
            una por persona. Quien creó el reporte no puede confirmarlo. Un rechazado no se confirma. */}
        {!rechazado && (
        <div className={`confirm-card${confirmado ? " is-on" : ""}`}>
          <div className="confirm-count" key={report.confirmaciones}>{report.confirmaciones}</div>
          <div className="confirm-text">
            <b>{report.confirmaciones === 1 ? "vecino confirmó" : "vecinos confirmaron"}</b>
            <span>
              {esMiReporte
                ? "Este es tu reporte: los vecinos pueden confirmarlo."
                : confirmado
                  ? "Gracias, tu confirmación ya cuenta."
                  : report.confirmaciones === 0
                    ? "Sé el primero en confirmar este reporte."
                    : "¿Tú también lo viste?"}
            </span>
          </div>
          {!esMiReporte && (
            <button className="confirm-btn" aria-pressed={confirmado} onClick={confirmar} disabled={guardando}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {confirmado ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M12 5v14M5 12h14" />}
              </svg>
              {confirmado ? "Confirmado" : "Yo también"}
            </button>
          )}
        </div>
        )}
        {avisoConfirmacion && (
          <p role="alert" style={{ margin: "-4px 0 12px", fontSize: 12, color: "var(--red)" }}>{avisoConfirmacion}</p>
        )}

        <AccesoChat canal={canal} onAbrirChat={onAbrirChat} />

        <div className="detail-label">Tipo de contaminación</div>
        <div className="detail-chips">
          {tiposDelReporte.map((t) => (
            <span key={t} className="detail-chip">
              <TipoIcon id={idPorTipo[t] || "otr"} size={14} />
              {t}
            </span>
          ))}
        </div>

        {report.marcas && report.marcas.length > 0 && (
          <>
            <div className="detail-label">Marcas visibles</div>
            <div className="detail-chips">
              {report.marcas.map((m) => (
                <span key={m} className="detail-chip is-plain">{m}</span>
              ))}
            </div>
          </>
        )}

        <div className="detail-label">Ubicación</div>
        <div className="location-card">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--teal)", flexShrink: 0 }}>
            <path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.800 12 21 12 21z" />
            <circle cx="12" cy="9.500" r="2.500" />
          </svg>
          <span className="location-coords">{coordsTexto}</span>
          <button className="location-action" onClick={copiarCoordenadas}>
            {copiado ? "Copiado ✓" : "Copiar"}
          </button>
          <a
            className="location-action is-primary"
            href={`https://www.google.com/maps?q=${report.lat},${report.lng}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver en mapa
          </a>
        </div>
      </div>

      {/* Resumen rápido de los REPORTES de este río, como en el wireframe. */}
      <div className="stat-grid">
        <div className="stat-tile">
          <div className="stat-tile-label">Reportes totales</div>
          <div className="stat-tile-value">{delMismoRio.length}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Última actualización</div>
          <div className="stat-tile-value" style={{ fontSize: 15 }}>{formatearFechaRelativa(fechaMasReciente)}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Corregimiento de referencia</div>
          <div className="stat-tile-value" style={{ fontSize: 15 }}>{report.corregimiento || "Por confirmar"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Tendencia</div>
          <div className="stat-tile-value" style={{ fontSize: 15, color: tendenciaColor }}>{tendenciaTexto}</div>
        </div>
      </div>

      {categoriasOrdenadas.length > 0 && (
        <>
          <div className="section-title">Contaminantes más comunes</div>
          <div className="info-card">
            {categoriasOrdenadas.map((c) => {
              const pct = Math.round((c.cant / totalCategorias) * 100);
              return (
                <div className="stat-bar-row" key={c.label}>
                  <div className="stat-bar-label">
                    <span>{c.label}</span>
                    <b>{pct}%</b>
                  </div>
                  <div className="stat-bar-track">
                    <div
                      className="stat-bar-fill"
                      style={{ width: `${pct}%`, background: colorPorContaminante[c.label] || COLOR_OTROS }}
                    />
                  </div>
                </div>
              );
            })}
            {marcasOrdenadas.length > 0 && (
              <p style={{ fontSize: 11.5, color: "var(--text-secondary)", margin: "10px 0 0" }}>
                Envases más reportados en este río: {marcasOrdenadas.slice(0, 3).map(([m]) => m).join(", ")}.
              </p>
            )}
          </div>
        </>
      )}

      <div className="section-title">Tendencia · últimos 30 días</div>
      <div style={{ margin: "0 16px 18px" }}>
        {totalTendencia > 0 ? (
          <>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 84 }}>
              {tendencia.map((t, i) => (
                <div key={t.inicio} style={{ textAlign: "center", flex: 1 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 3 }}>
                    {t.total}
                  </div>
                  <div
                    style={{
                      height: `${(t.total / maxTotal) * 54 + 4}px`,
                      background: i === tendencia.length - 1 ? COLOR_TENDENCIA_ACTUAL : COLOR_TENDENCIA,
                      borderRadius: "4px 4px 0 0",
                    }}
                    title={`${t.total} ${t.total === 1 ? "reporte" : "reportes"} · ${t.inicio} a ${t.fin}`}
                  />
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>Hace 30 días</span>
              <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>Hoy</span>
            </div>
          </>
        ) : (
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
            Aún no hay reportes recientes (últimos 30 días) para graficar una tendencia.
          </p>
        )}
      </div>

      <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span>Fotos de la comunidad</span>
        {fotos.length > 0 && (
          <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>
            {fotos.length} {fotos.length === 1 ? "foto" : "fotos"}
          </span>
        )}
      </div>
      {fotos.length > 0 ? (
        <div className="gallery-grid">
          {fotos.map((f) => (
            <div key={f.id} className="gallery-tile" style={{ backgroundImage: `url(${f.foto})` }} />
          ))}
        </div>
      ) : (
        <p style={{ margin: "0 16px 18px", fontSize: 12, color: "var(--text-secondary)" }}>
          Aún no hay fotos para este río — sé el primero en reportar con una foto.
        </p>
      )}

      {/* Información GENERAL del río (no de los reportes): cuenca, superficie,
          longitud, vertiente y uso principal. Si no tenemos datos verificados
          para este río, se dice honestamente en vez de inventar. */}
      <div className="section-title">Información adicional</div>
      {infoGeneral ? (
        <div className="info-card">
          {infoGeneral.porUbicacion && (
            <p style={{ fontSize: 11.5, color: "var(--text-secondary)", margin: "0 0 10px" }}>
              No tenemos registrado un río con el nombre «{report.rio}». Por su ubicación, este punto está en la zona
              del <b>{infoGeneral.rio}</b>; estos son sus datos.
            </p>
          )}
          <dl style={{ margin: 0 }}>
            <dt>Cuenca hidrográfica</dt>
            <dd>{infoGeneral.cuenca}</dd>
            <dt>Superficie de la cuenca</dt>
            <dd>{infoGeneral.superficie}</dd>
            <dt>Longitud del río principal</dt>
            <dd>{infoGeneral.longitud}</dd>
            <dt>Vertiente</dt>
            <dd>{infoGeneral.vertiente}</dd>
            <dt>Uso principal</dt>
            <dd>{infoGeneral.usoPrincipal}</dd>
          </dl>
          <p style={{ fontSize: 10.5, color: "var(--text-secondary)", margin: "10px 0 0" }}>
            Fuente: {infoGeneral.fuente ?? FUENTE_INFO_GENERAL}.
          </p>
        </div>
      ) : (
        <p style={{ margin: "0 16px 18px", fontSize: 12, color: "var(--text-secondary)" }}>
          Aún no tenemos información general verificada para este río (cuenca, longitud, uso principal). Solo se
          muestran los datos que sí vienen de reportes reales de la comunidad.
        </p>
      )}

      <div className="section-title">Reportes a lo largo del río</div>
      <div className="info-card" style={{ padding: 10 }}>
        <div style={{ borderRadius: 10, overflow: "hidden", height: 150 }}>
          <MapContainer
            center={[report.lat, report.lng]}
            zoom={12}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom={false}
          >
            <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {trazoDelRio && (
              <Polyline positions={trazoDelRio} pathOptions={{ color: COLOR_RIO, weight: 4, opacity: 0.85 }} />
            )}
            {delMismoRio.map((r) => {
              const activo = esReporteActivo(r);
              let nota = "";
              if (!activo) nota = ["atendido", "rechazado"].includes(r.estado) ? ` · ${etiquetaEstado[r.estado]}` : ` · Hace más de ${ventanaDias} días`;
              return (
                <CircleMarker
                  key={r.id}
                  center={[r.lat, r.lng]}
                  radius={7}
                  pathOptions={{
                    color: colorPorSeveridad[r.severidad],
                    fillOpacity: activo ? 0.85 : 0.3,
                    opacity: activo ? 1 : 0.75,
                    dashArray: activo ? null : "3 3",
                    weight: 2,
                  }}
                >
                  <Tooltip>
                    {labelSeveridad[r.severidad]} · {r.tipo}
                    {nota}
                  </Tooltip>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>
        <p style={{ fontSize: 12, fontWeight: 600, margin: "10px 0 2px" }}>
          {delMismoRio.length} {delMismoRio.length === 1 ? "reporte en el mapa" : "reportes en el mapa"} · {activosDelRio}{" "}
          {activosDelRio === 1 ? "activo" : "activos"}
        </p>
        <p style={{ fontSize: 11, color: "var(--text-secondary)", margin: 0 }}>
          Cada punto es un reporte, ubicado según sus coordenadas GPS. Activo: sin cerrar (nuevo, en revisión o enviado a la autoridad) y de los últimos {ventanaDias} días.
          Los puntos claros ya se atendieron o son más antiguos.
        </p>
      </div>

      {/* Historial de reportes de este río, más reciente primero. */}
      <div className="section-title">Historial de reportes</div>
      <div className="info-card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="history-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Severidad</th>
            </tr>
          </thead>
          <tbody>
            {delMismoRio.slice(0, 8).map((r) => (
              <tr key={r.id}>
                <td>{formatearFechaRelativa(r.fecha)}</td>
                <td>{r.tipos ? r.tipos.join(", ") : r.tipo}</td>
                <td style={{ color: colorPorSeveridad[r.severidad], fontWeight: 700 }}>
                  {labelSeveridad[r.severidad]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {delMismoRio.length > 8 && (
          <p style={{ fontSize: 11, color: "var(--text-secondary)", margin: 0, padding: "8px 14px" }}>
            Mostrando los 8 reportes más recientes de {delMismoRio.length} en total.
          </p>
        )}
      </div>

      <div className="detail-body" style={{ paddingTop: 0 }}>
        {focoCritico && (
          <div className="alert-box">⚠️ Alerta de foco crítico: múltiples reportes en este río</div>
        )}

        {/* Estado del reporte:
            - "nuevo": cualquier persona con sesión puede escalarlo a la autoridad.
            - Los demás cambios (revisar, atender, rechazar) los hace un administrador en el
              panel. Cada cambio queda en el historial. Un rechazado no muestra botón. */}
        {report.estado === "nuevo" && (
          <button className="submit-btn" style={{ marginTop: 14 }} disabled={guardando} onClick={escalar}>
            Escalar a autoridad (MiAmbiente / ANAM)
          </button>
        )}
        {!rechazado && report.estado !== "nuevo" && (
          <button className="submit-btn" style={{ marginTop: 14, opacity: 0.6 }} disabled>
            {{ "en revisión": "En revisión por el equipo", atendido: "Atendido ✓" }[report.estado] ?? "Ya enviado a MiAmbiente / ANAM"}
          </button>
        )}
        {avisoEstado && (
          <p role="alert" style={{ margin: "10px 0 0", fontSize: 12, color: "var(--red)" }}>{avisoEstado}</p>
        )}

        {enLaBase && (
          <>
            <div className="detail-label" style={{ marginTop: 18 }}>Historial del estado</div>
            {historial.length === 0 ? (
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
                Sin cambios de estado todavía.
              </p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0", display: "flex", flexDirection: "column", gap: 8 }}>
                {historial.map((h, i) => (
                  <li key={`${h.creadoEn}-${i}`} style={{ fontSize: 12.5, display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: colorHistorial[h.estadoNuevo] ?? "var(--teal)", marginTop: 5, flexShrink: 0 }} />
                    <span>
                      <b>{etiquetaEstado[h.estadoNuevo] ?? h.estadoNuevo}</b>
                      <span style={{ color: "var(--text-secondary)" }}>
                        {" · "}por {h.usuarioNombre ?? "un usuario eliminado"} · {etiquetaDia(h.creadoEn)}, {horaCorta(h.creadoEn)}
                      </span>
                      {h.motivo && <span style={{ display: "block", color: "var(--text-secondary)" }}>Motivo: {h.motivo}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
