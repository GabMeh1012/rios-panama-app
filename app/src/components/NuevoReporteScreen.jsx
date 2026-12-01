import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { tiposContaminacion, marcasCategorias, identificarRio, DISTANCIA_MAXIMA_RIO } from "../data/seedReports";
import TipoIcon from "./TipoIcon";
import RiosEnMapa from "./RiosEnMapa";
import { riosTrazos } from "../data/riosTrazos";
import { comprimirFoto, tamanoLegible } from "../utils/imagen";

const pinIcon = new L.DivIcon({
  html: '<div style="width:18px;height:18px;border-radius:50% 50% 50% 0;background:#0a3d47;transform:rotate(-45deg);border:2px solid #fff"></div>',
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 18],
});

const nombresRios = Object.keys(riosTrazos).sort((a, b) => a.localeCompare(b, "es"));

const CENTRO_PANAMA = [8.6, -80.2];
// Para marcar el punto con un toque hay que estar cerca: con el mapa alejado, un toque
// puede caer a kilómetros del lugar real (y asignar otro río).
const ZOOM_MINIMO = 13;
const ZOOM_PUNTO = 15;
// Si el GPS no es más preciso que esto (metros), se pide marcar el punto a mano.
const PRECISION_MAXIMA = 500;
const ESPERA_GPS = 15000; // ms
const DESCRIPCION_MAXIMA = 2000; // lo mismo que acepta la API
const OTRA_MARCA_MAXIMA = 100;

// Con el mapa alejado, el toque solo acerca el mapa; de cerca, marca el punto.
function ClicMapa({ onMover }) {
  const map = useMap();
  useMapEvents({
    click(e) {
      if (map.getZoom() < ZOOM_MINIMO) {
        map.setView(e.latlng, ZOOM_PUNTO);
        return;
      }
      onMover(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function NuevoReporteScreen({ onGuardar, borradorRef }) {
  const [foto, setFoto] = useState(null); // { blob, dataUrl, ancho, alto, bytes, bytesOriginal }
  const [procesandoFoto, setProcesandoFoto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [coords, setCoords] = useState(null);
  // Mapa para marcar el punto a mano cuando no hay GPS: { centro, zoom, aviso } o null.
  const [mapaManual, setMapaManual] = useState(null);
  const [vistaMapa, setVistaMapa] = useState(0); // cambia para volver a centrar el mapa
  const pedidoGps = useRef(0);
  const camaraRef = useRef(null);
  const galeriaRef = useRef(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [rioEnfocado, setRioEnfocado] = useState(""); // río elegido en la lista, solo para ubicarlo en el mapa
  const [nombreDetectado, setNombreDetectado] = useState(null);
  const [tiposSeleccionados, setTiposSeleccionados] = useState([]);
  const [categoriaMarca, setCategoriaMarca] = useState(marcasCategorias[0].id);
  const [marcasSeleccionadas, setMarcasSeleccionadas] = useState({}); // { "plast__Coca-Cola": true, ... }
  const [otraMarca, setOtraMarca] = useState("");
  const [severidad, setSeveridad] = useState("moderado");
  const [descripcion, setDescripcion] = useState("");
  const [error, setError] = useState("");

  // Avisa a la app si hay datos sin enviar, para preguntar antes de salir.
  const hayCambios =
    !!foto || procesandoFoto || !!coords || tiposSeleccionados.length > 0 ||
    Object.values(marcasSeleccionadas).some(Boolean) || !!otraMarca.trim() ||
    severidad !== "moderado" || !!descripcion.trim();
  const estadoBorrador = enviando ? "enviando" : hayCambios ? "cambios" : null;

  useEffect(() => {
    borradorRef.current = estadoBorrador;
    if (!estadoBorrador) return;
    // Al recargar o cerrar la pestaña, el navegador también pregunta.
    function antesDeCerrar(e) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", antesDeCerrar);
    return () => {
      window.removeEventListener("beforeunload", antesDeCerrar);
      borradorRef.current = null;
    };
  }, [estadoBorrador, borradorRef]);

  // Al salir del formulario se ignora una respuesta tardía del GPS.
  useEffect(() => {
    const pedidos = pedidoGps;
    return () => {
      pedidos.current++;
    };
  }, []);

  // La foto es obligatoria. Se achica aquí mismo (máx. 1280 px, ~150–350 KB)
  // para que ocupe poco espacio y gaste pocos datos al enviarla.
  async function handleFoto(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir la misma foto si hace falta
    if (!file) return;
    setError("");
    setProcesandoFoto(true);
    try {
      setFoto(await comprimirFoto(file));
      if (!coords && !mapaManual && !buscandoGps) pedirUbicacion();
    } catch (err) {
      setFoto(null);
      setError(err.message || "No se pudo leer la foto. Prueba con otra imagen.");
    } finally {
      setProcesandoFoto(false);
    }
  }

  function ubicar(lat, lng) {
    setCoords({ lat, lng });
    const { rio } = identificarRio(lat, lng);
    setNombreDetectado(rio === "Punto sin identificar" ? null : rio);
  }

  // Sin GPS (o con uno impreciso) NO se inventa una ubicación: se muestra el mapa
  // para que la persona marque el punto. Si ya había marcado uno, se conserva.
  function pedirPuntoManual(centro, zoom, aviso) {
    setBuscandoGps(false);
    setMapaManual({ centro, zoom, aviso });
    setVistaMapa((v) => v + 1);
  }

  function pedirUbicacion() {
    const pedido = ++pedidoGps.current;
    if (!navigator.geolocation) {
      pedirPuntoManual(CENTRO_PANAMA, 6, "Este dispositivo no permite usar el GPS.");
      return;
    }
    setBuscandoGps(true);
    // El "timeout" del navegador no cuenta mientras pregunta por el permiso: si la persona
    // ignora esa pregunta, este temporizador evita quedarse esperando para siempre.
    let respondio = false;
    setTimeout(() => {
      if (respondio || pedido !== pedidoGps.current) return;
      pedirPuntoManual(CENTRO_PANAMA, 6, "No pudimos obtener tu ubicación.");
    }, ESPERA_GPS + 1000);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        respondio = true;
        if (pedido !== pedidoGps.current) return;
        const { latitude, longitude, accuracy } = pos.coords;
        if (accuracy > PRECISION_MAXIMA) {
          pedirPuntoManual([latitude, longitude], 12, "Tu ubicación no es lo bastante precisa.");
          return;
        }
        setBuscandoGps(false);
        setMapaManual(null);
        setRioEnfocado("");
        ubicar(latitude, longitude);
        setVistaMapa((v) => v + 1);
      },
      () => {
        respondio = true;
        if (pedido !== pedidoGps.current) return;
        pedirPuntoManual(CENTRO_PANAMA, 6, "No pudimos obtener tu ubicación.");
      },
      { enableHighAccuracy: true, timeout: ESPERA_GPS, maximumAge: 60000 }
    );
  }

  function moverPin(lat, lng) {
    pedidoGps.current++; // el punto marcado a mano manda sobre una respuesta tardía del GPS
    setBuscandoGps(false);
    ubicar(lat, lng);
  }

  function toggleTipo(tipoLabel) {
    setTiposSeleccionados((prev) =>
      prev.includes(tipoLabel) ? prev.filter((t) => t !== tipoLabel) : [...prev, tipoLabel]
    );
  }

  function toggleMarca(catId, brand) {
    const key = `${catId}__${brand}`;
    setMarcasSeleccionadas((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const marcasElegidas = Object.keys(marcasSeleccionadas)
    .filter((k) => marcasSeleccionadas[k])
    .map((k) => k.split("__")[1]);
  const categoriaActiva = marcasCategorias.find((c) => c.id === categoriaMarca) ?? marcasCategorias[0];

  async function handleSubmit() {
    if (enviando) return;
    if (procesandoFoto) return setError("Espera a que termine de prepararse la foto.");
    if (!foto) return setError("Agrega una foto del río: es obligatoria.");
    if (!coords) return setError("Marca en el mapa el punto exacto del reporte, o usa tu ubicación actual.");
    if (tiposSeleccionados.length === 0) return setError("Elige al menos un tipo de contaminación.");
    setError("");
    const { rio, provincia, corregimiento } = identificarRio(coords.lat, coords.lng);
    const marcas = [...marcasElegidas, ...(otraMarca.trim() ? [otraMarca.trim()] : [])];
    setEnviando(true);
    // onGuardar sube la foto y crea el reporte; si algo falla, devuelve el mensaje de error.
    const mensaje = await onGuardar({
      rio,
      provincia,
      corregimiento,
      lat: coords.lat,
      lng: coords.lng,
      tipos: tiposSeleccionados,
      tipo: tiposSeleccionados[0],
      marcas: marcas.length ? marcas : null,
      severidad,
      descripcion: descripcion.trim() || "Sin descripción adicional.",
      foto,
    });
    setEnviando(false);
    if (mensaje) setError(mensaje);
  }

  return (
    <div className="screen">
      <div className="form-section">
        <div className="photo-box" style={{ cursor: "default", marginBottom: 10 }}>
          {procesandoFoto ? (
            <span>Preparando la foto…</span>
          ) : foto ? (
            <img src={foto.dataUrl} alt="Foto del río capturada" />
          ) : (
            <>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1f7a6c" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              <span>Foto del río (obligatoria)</span>
              <span style={{ fontSize: 11 }}>Toma una foto o elígela de tu galería</span>
            </>
          )}
        </div>
        {foto && !procesandoFoto && (
          <div style={{ fontSize: 11.5, color: "var(--text-secondary)", margin: "0 0 10px" }}>
            <span>
              Foto lista · {tamanoLegible(foto.bytes)}
              {foto.bytesOriginal > foto.bytes ? ` (antes ${tamanoLegible(foto.bytesOriginal)})` : ""}
            </span>
          </div>
        )}
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button type="button" className="brand-tab" style={{ flex: 1 }} disabled={procesandoFoto || enviando} onClick={() => camaraRef.current.click()}>
            Tomar foto
          </button>
          <button type="button" className="brand-tab" style={{ flex: 1 }} disabled={procesandoFoto || enviando} onClick={() => galeriaRef.current.click()}>
            Elegir de la galería
          </button>
        </div>
        {/* "capture" abre la cámara en el celular; sin "capture" se puede elegir una foto guardada. */}
        <input ref={camaraRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={handleFoto} />
        <input ref={galeriaRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFoto} />

        <label className="field-label">Ubicación</label>
        {coords || mapaManual ? (
          <>
            {!coords && (
              <p role="status" style={{ fontSize: 12, color: "var(--amber)", background: "var(--amber-bg)", borderRadius: 10, padding: "8px 10px", margin: "0 0 8px" }}>
                {mapaManual.aviso} Marca el punto en el mapa: toca una vez para acercarte y otra vez en el lugar exacto.
              </p>
            )}
            <label htmlFor="rio-en-mapa" style={{ display: "block", fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>
              Los ríos registrados están en azul. Elige uno para verlo en el mapa:
            </label>
            <select
              id="rio-en-mapa"
              value={rioEnfocado}
              onChange={(e) => {
                setRioEnfocado(e.target.value);
                if (!e.target.value) setVistaMapa((v) => v + 1); // vuelve a la vista inicial o al punto marcado
              }}
              style={{ width: "100%", minHeight: 44, fontSize: 16, fontFamily: "inherit", color: "var(--navy)", background: "#fff", border: "1px solid #c9d8d5", borderRadius: 10, padding: "0 10px", marginBottom: 8 }}
            >
              <option value="">Todos los ríos</option>
              {nombresRios.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <div style={{ height: 240, borderRadius: 12, overflow: "hidden", marginBottom: 4 }}>
              <MapContainer
                key={vistaMapa}
                center={coords ? [coords.lat, coords.lng] : mapaManual.centro}
                zoom={coords ? 14 : mapaManual.zoom}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <RiosEnMapa enfocado={rioEnfocado} />
                {coords && (
                  <Marker
                    position={[coords.lat, coords.lng]}
                    icon={pinIcon}
                    draggable
                    eventHandlers={{ dragend: (e) => moverPin(e.target.getLatLng().lat, e.target.getLatLng().lng) }}
                  />
                )}
                <ClicMapa onMover={moverPin} />
              </MapContainer>
            </div>
            {coords && (
              <div className="gps-row">
                📍 {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </div>
            )}
            {!coords || mapaManual ? (
              <button
                type="button"
                className="brand-tab"
                style={{ margin: "4px 0 10px" }}
                disabled={buscandoGps}
                onClick={pedirUbicacion}
              >
                {buscandoGps ? "Buscando ubicación..." : "Intentar con el GPS"}
              </button>
            ) : null}
            {!coords ? null : nombreDetectado ? (
              <div style={{ fontSize: 11.5, color: "var(--teal)", marginBottom: 14, display: "flex", alignItems: "center", gap: 5 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                Detectado: {nombreDetectado} — corrígelo arrastrando el pin si no es exacto.
              </div>
            ) : (
              <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 14 }}>
                No hay un río registrado a {DISTANCIA_MAXIMA_RIO} m o menos de este punto. Si no es el lugar correcto, arrastra el pin o toca el mapa. Puedes enviarlo igual: se guardará como "Punto sin identificar".
              </div>
            )}
          </>
        ) : (
          <button
            type="button"
            className="submit-btn"
            style={{ background: "var(--gray-bg)", color: "var(--navy)", boxShadow: "none", marginBottom: 14 }}
            disabled={buscandoGps}
            onClick={pedirUbicacion}
          >
            {buscandoGps ? "Buscando ubicación..." : "Usar mi ubicación actual"}
          </button>
        )}

        <label className="field-label">Tipo de contaminación (elige una o más)</label>
        <div className="tipo-grid">
          {tiposContaminacion.map((t) => {
            const activo = tiposSeleccionados.includes(t.label);
            return (
              <button
                type="button"
                key={t.id}
                onClick={() => toggleTipo(t.label)}
                className={`tipo-tile ${activo ? "active" : ""}`}
              >
                <span className="icon-wrap">
                  <TipoIcon id={t.id} />
                </span>
                <span style={{ flex: 1 }}>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8 }}>
          <label className="field-label" style={{ marginBottom: 0 }}>
            Marcas observadas <span style={{ color: "#9fb3b0" }}>(opcional)</span>
          </label>
          {marcasElegidas.length > 0 && (
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--teal)" }}>
              {marcasElegidas.length} {marcasElegidas.length === 1 ? "marca seleccionada" : "marcas seleccionadas"}
            </span>
          )}
        </div>

        <div className="brand-tabs">
          {marcasCategorias.map((c) => (
            <button
              type="button"
              key={c.id}
              onClick={() => setCategoriaMarca(c.id)}
              className={`brand-tab ${categoriaMarca === c.id ? "active" : ""}`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="brand-panel">
          <div className="brand-hint">{categoriaActiva.hint}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {categoriaActiva.brands.map((b) => {
              const key = `${categoriaActiva.id}__${b}`;
              const activo = !!marcasSeleccionadas[key];
              return (
                <button
                  type="button"
                  key={b}
                  onClick={() => toggleMarca(categoriaActiva.id, b)}
                  className={`brand-chip ${activo ? "active" : ""}`}
                >
                  {activo && (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  )}
                  {b}
                </button>
              );
            })}
          </div>
        </div>

        <label className="field-label">¿Otra marca no listada?</label>
        <input
          className="field"
          placeholder="Ej. nombre en el empaque o envase"
          maxLength={OTRA_MARCA_MAXIMA}
          value={otraMarca}
          onChange={(e) => setOtraMarca(e.target.value)}
        />

        <label className="field-label">Severidad</label>
        <div className="severity-row">
          {["leve", "moderado", "critico"].map((s) => (
            <div
              key={s}
              className={`severity-pill ${s} ${severidad === s ? "selected" : ""}`}
              onClick={() => setSeveridad(s)}
            >
              {s === "leve" ? "Leve" : s === "moderado" ? "Moderado" : "Crítico"}
            </div>
          ))}
        </div>

        <label className="field-label">Descripción (opcional)</label>
        <textarea
          className="field"
          rows={3}
          placeholder="¿Qué observas? Color del agua, olor, basura, peces muertos..."
          maxLength={DESCRIPCION_MAXIMA}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
        {descripcion.length >= DESCRIPCION_MAXIMA * 0.8 && (
          <p style={{ margin: "-6px 0 12px", fontSize: 11, color: "var(--text-secondary)", textAlign: "right" }}>
            {descripcion.length} de {DESCRIPCION_MAXIMA} caracteres
          </p>
        )}

        {error && <p className="error-text" role="alert">{error}</p>}

        <button className="submit-btn" onClick={handleSubmit} disabled={enviando || procesandoFoto}>
          {enviando ? "Enviando reporte y foto…" : "Enviar reporte"}
        </button>
      </div>
    </div>
  );
}
