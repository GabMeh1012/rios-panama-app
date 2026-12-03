// Piezas pequeñas que se repiten en las pantallas del panel.
import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, useMap } from "react-leaflet";
import { riosTrazos, COLOR_RIO } from "../data/riosTrazos";
import { SEVERIDAD, ESTADO, hace } from "./util";

export function Icono({ d, tam = 22 }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

export const ICONOS = {
  resumen: <><path d="M4 11l8-7 8 7v9H4z" /><path d="M10 20v-6h4v6" /></>,
  reportes: <path d="M5 7h14M5 12h14M5 17h9" />,
  rios: <path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0" />,
  ajustes: <><path d="M4 8h10M18 8h2M4 16h2M10 16h10" /><circle cx="16" cy="8" r="2" /><circle cx="8" cy="16" r="2" /></>,
  volver: <path d="M15 5l-7 7 7 7" />,
  campana: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  marcar: <path d="M5 12l5 5 9-10" />,
  actualizar: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></>,
};

export function InsigniaSeveridad({ severidad }) {
  const s = SEVERIDAD[severidad] ?? SEVERIDAD.leve;
  return <span className="adm-insignia" style={{ background: s.fondo, color: s.texto }}>{s.label}</span>;
}

export function InsigniaEstado({ estado }) {
  const e = ESTADO[estado] ?? { label: estado, fondo: "#eee", texto: "#333" };
  return <span className="adm-insignia" style={{ background: e.fondo, color: e.texto }}>{e.label}</span>;
}

// Foto del reporte; si no tiene o no carga, un recuadro "Sin foto" en vez del ícono roto del navegador.
export function Foto({ src, className, alt = "", textoSinFoto = "Sin foto", ...resto }) {
  const [fallo, setFallo] = useState(false);
  useEffect(() => setFallo(false), [src]);
  if (!src || fallo) return <span className={`${className} adm-sin-foto`} aria-hidden={alt ? undefined : "true"}>{textoSinFoto}</span>;
  return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFallo(true)} {...resto} />;
}

export function Miniatura({ foto }) {
  return <Foto src={foto} className="adm-miniatura" />;
}

// Tarjeta de un reporte en las listas.
export function TarjetaReporte({ r, alTocar, seleccionable, seleccionado, mostrarNumero, activo }) {
  const s = SEVERIDAD[r.severidad] ?? SEVERIDAD.leve;
  return (
    <button
      type="button"
      className={`adm-item${seleccionado ? " seleccionado" : ""}${activo ? " activo" : ""}`}
      style={{ borderLeftColor: s.color }}
      aria-pressed={seleccionable ? !!seleccionado : undefined}
      onClick={alTocar}
    >
      {seleccionable && <span className="adm-casilla" aria-hidden="true">{seleccionado ? "✓" : ""}</span>}
      <Miniatura foto={r.foto} />
      <span className="adm-item-cuerpo">
        <b>{r.rio}</b>
        <i>
          {mostrarNumero ? `#${r.id} · ` : ""}
          {r.tipos?.join(", ") || r.tipo} · {r.provincia} · {hace(r.creadoEn)}
        </i>
        <span className="adm-insignias">
          <InsigniaSeveridad severidad={r.severidad} />
          <InsigniaEstado estado={r.estado} />
        </span>
      </span>
    </button>
  );
}

// Ajusta la vista del mapa a los puntos y trazos que se muestran.
function Encuadre({ limites }) {
  const map = useMap();
  const clave = JSON.stringify(limites);
  useEffect(() => {
    if (limites.length === 1) map.setView(limites[0], 14);
    else if (limites.length > 1) map.fitBounds(limites, { padding: [24, 24], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, map]);
  return null;
}

// Mapa con los cauces de los ríos y los reportes como puntos de color según su severidad.
// rios: nombres de los ríos cuyo cauce se dibuja (null = todos). encuadrar: "puntos" o "rios".
export function MapaAdmin({ puntos = [], rios = null, alTocar, altura = 220, encuadrar = "puntos", centro = [8.6, -80.2] }) {
  const nombres = rios ?? Object.keys(riosTrazos);
  const limites =
    encuadrar === "rios"
      ? nombres.flatMap((n) => (riosTrazos[n] || []).flat())
      : puntos.map((p) => [Number(p.lat), Number(p.lng)]);
  return (
    <div className="adm-mapa" style={{ height: altura }}>
      <MapContainer center={centro} zoom={7} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
        <TileLayer attribution="&copy; colaboradores de OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {nombres.map((n) =>
          riosTrazos[n] ? (
            <Polyline key={n} positions={riosTrazos[n]} pathOptions={{ color: COLOR_RIO, weight: 3, opacity: 0.8 }}>
              <Tooltip sticky>{n}</Tooltip>
            </Polyline>
          ) : null
        )}
        {puntos.map((p) => (
          <CircleMarker
            key={p.id}
            center={[Number(p.lat), Number(p.lng)]}
            radius={8}
            pathOptions={{ color: "#fff", weight: 2, fillColor: (SEVERIDAD[p.severidad] ?? SEVERIDAD.leve).color, fillOpacity: 0.95 }}
            eventHandlers={alTocar ? { click: () => alTocar(p) } : undefined}
          >
            <Tooltip>
              #{p.id} · {p.rio} · {(SEVERIDAD[p.severidad] ?? SEVERIDAD.leve).label}
            </Tooltip>
          </CircleMarker>
        ))}
        <Encuadre limites={limites} />
      </MapContainer>
    </div>
  );
}

// Panel que sube desde abajo (motivo de rechazo, alertas...). Se cierra con Esc o tocando fuera.
export function Hoja({ titulo, alCerrar, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="adm-hoja"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) alCerrar();
      }}
    >
      <div className="adm-hoja-contenido">
        <h2 className="adm-sec">{titulo}</h2>
        {children}
      </div>
    </dialog>
  );
}

// Barras horizontales simples para las estadísticas.
export function Barras({ filas, color = "var(--adm-morado)" }) {
  const max = Math.max(1, ...filas.map((f) => f.total));
  return (
    <div className="adm-barras">
      {filas.map((f) => (
        <div className="adm-barra-fila" key={f.nombre}>
          <span className="adm-barra-nombre">{f.nombre}</span>
          <span className="adm-barra"><span style={{ width: `${(f.total / max) * 100}%`, background: color }} /></span>
          <b>{f.total}</b>
        </div>
      ))}
    </div>
  );
}

export function Cargando({ texto = "Cargando…" }) {
  return <p className="adm-nota adm-centro" role="status">{texto}</p>;
}
