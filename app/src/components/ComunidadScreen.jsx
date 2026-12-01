import { useState } from "react";
import { zonas } from "../data/panamaZonas";
import { momentoCorto } from "../utils/fecha";
import "../comunidad.css";

// Zonas en el mismo orden que el filtro del mapa (sin "Todas").
const ORDEN_ZONAS = zonas.filter((z) => z !== "Todas");

// Zona de un río a partir de su provincia ("Azuero (Herrera/Los Santos)" -> "Azuero").
export function zonaDe(provincia) {
  if (!provincia) return "Otros";
  return ORDEN_ZONAS.find((z) => provincia.includes(z)) || provincia;
}

export function IconoRio({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M2 8c2.5-2 4.5-2 7 0s4.5 2 7 0 4-2 6-.5" />
      <path d="M2 13c2.5-2 4.5-2 7 0s4.5 2 7 0 4-2 6-.5" />
      <path d="M2 18c2.5-2 4.5-2 7 0s4.5 2 7 0 4-2 6-.5" />
    </svg>
  );
}

export function IconoAlerta({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Foco crítico">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  );
}

function IconoGeneral() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

// Texto del último mensaje: "Tú: …" si lo escribió quien mira.
function vistaPrevia(canal, usuario) {
  const u = canal.ultimo;
  if (!u) return null;
  const autor = usuario && u.autorId === usuario.id ? "Tú" : u.autorNombre;
  return `${autor}: ${u.texto}`;
}

function TarjetaCanal({ canal, usuario, critico, general, onAbrir }) {
  const conNovedades = canal.noLeidos > 0;
  const vacio = !canal.ultimo;
  return (
    <button type="button" className={`com-canal${general ? " general" : ""}`} onClick={() => onAbrir(canal)}>
      <span className={`com-canal-icono${general ? " general" : vacio ? " vacio" : ""}`}>
        {general ? <IconoGeneral /> : <IconoRio />}
      </span>
      <span className="com-canal-cuerpo">
        <span className="com-canal-fila">
          <span className="com-canal-nombre">{canal.nombre}</span>
          {critico && (
            <span className="com-canal-alerta">
              <IconoAlerta />
            </span>
          )}
          <span style={{ flex: 1 }} />
          {canal.ultimo && (
            <span className={`com-canal-hora${conNovedades ? " nueva" : ""}`}>{momentoCorto(canal.ultimo.creadoEn)}</span>
          )}
        </span>
        <span className="com-canal-fila">
          <span className={`com-canal-previa${conNovedades ? " nueva" : ""}${vacio ? " vacia" : ""}`}>
            {vacio ? "Sin mensajes · sé el primero" : vistaPrevia(canal, usuario)}
          </span>
          {conNovedades && (
            <span className="com-no-leidos" aria-label={`${canal.noLeidos} mensajes sin leer`}>
              {canal.noLeidos > 99 ? "99+" : canal.noLeidos}
            </span>
          )}
        </span>
        {general && <span className="com-canal-desc">Campañas, noticias y avisos de todos los ríos</span>}
      </span>
    </button>
  );
}

// Pantalla "Comunidad": lista de canales (General + un canal por río),
// agrupados por zona, con el último mensaje y los mensajes sin leer.
export default function ComunidadScreen({ canales, riosCriticos, usuario, disponible, onAbrirCanal, onReintentar }) {
  const [busqueda, setBusqueda] = useState("");
  const criticos = new Set(riosCriticos.map((c) => c.rio));

  const general = canales.find((c) => c.rioId == null);
  const texto = busqueda.trim().toLowerCase();
  const rios = canales
    .filter((c) => c.rioId != null)
    .map((c) => ({ ...c, zona: zonaDe(c.provincia) }))
    .filter((c) => !texto || c.nombre.toLowerCase().includes(texto) || c.zona.toLowerCase().includes(texto));

  // Grupos por zona, en el orden del mapa. Dentro de cada zona: primero los de
  // actividad más reciente, luego los que no tienen mensajes (A–Z).
  const nombresZonas = [...new Set(rios.map((c) => c.zona))].sort((a, b) => {
    const ia = ORDEN_ZONAS.indexOf(a);
    const ib = ORDEN_ZONAS.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b, "es");
  });
  const grupos = nombresZonas.map((zona) => ({
    zona,
    canales: rios
      .filter((c) => c.zona === zona)
      .sort((a, b) => (b.ultimo?.id ?? 0) - (a.ultimo?.id ?? 0) || a.nombre.localeCompare(b.nombre, "es")),
  }));
  const mostrarGeneral = general && (!texto || "general".includes(texto));

  return (
    <div className="screen">
      <div style={{ padding: "16px 16px 4px" }}>
        <h1 className="com-titulo">Comunidad</h1>
        <p className="com-subtitulo">Conversa con los vecinos de cada río</p>
      </div>

      <div className="search-box">
        <label htmlFor="buscar-canal" className="solo-lector">Buscar río o zona</label>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
        <input
          id="buscar-canal"
          type="text"
          placeholder="Buscar río o zona…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {!disponible && canales.length === 0 && (
        <div className="com-aviso-error">
          No se pudo cargar la Comunidad. Revisa tu conexión.
          <button type="button" onClick={onReintentar}>Reintentar</button>
        </div>
      )}

      {mostrarGeneral && (
        <TarjetaCanal canal={general} usuario={usuario} general onAbrir={onAbrirCanal} />
      )}

      {grupos.map((g) => (
        <section key={g.zona}>
          <h2 className="com-zona">{g.zona}</h2>
          {g.canales.map((c) => (
            <TarjetaCanal
              key={c.rioId}
              canal={c}
              usuario={usuario}
              critico={criticos.has(c.nombre)}
              onAbrir={onAbrirCanal}
            />
          ))}
        </section>
      ))}

      {texto && grupos.length === 0 && !mostrarGeneral && (
        <p style={{ padding: "0 16px", fontSize: 12, color: "var(--text-secondary)" }}>
          No hay canales que coincidan con la búsqueda.
        </p>
      )}
      <div style={{ height: 16 }} />
    </div>
  );
}
