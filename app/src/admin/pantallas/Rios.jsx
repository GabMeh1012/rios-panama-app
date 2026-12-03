import { useState } from "react";
import { esActivo, faltanDatos, normalizar } from "../util";

const FILTROS = [
  ["todos", "Todos"],
  ["foco", "Con foco crítico"],
  ["falta", "Faltan datos"],
];

// Catálogo de ríos de la base de datos, con sus reportes activos y alertas.
export default function Rios({ reportes, rios, focos, regla, filtroInicial, alAbrirRio }) {
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState(filtroInicial ?? "todos");
  const texto = normalizar(q.trim());

  const lista = rios
    .map((rio) => {
      const suyos = reportes.filter((r) => r.rioId === rio.id);
      return {
        rio,
        total: suyos.filter((r) => r.estado !== "rechazado").length,
        activos: suyos.filter((r) => esActivo(r, regla)).length,
        foco: focos.some((f) => f.rio === rio.nombre),
        falta: faltanDatos(rio),
      };
    })
    .filter((v) => (filtro === "foco" ? v.foco : filtro === "falta" ? v.falta : true))
    .filter((v) => !texto || normalizar(`${v.rio.nombre} ${v.rio.provincia} ${v.rio.cuenca} ${v.rio.corregimiento}`).includes(texto))
    .sort((a, b) => Number(b.foco) - Number(a.foco) || b.activos - a.activos || a.rio.nombre.localeCompare(b.rio.nombre, "es"));

  return (
    <div className="adm-pagina">
      <header className="adm-cabecera">
        <div className="adm-cabecera-texto">
          <h1>Ríos</h1>
          <p>Catálogo y fichas informativas</p>
        </div>
      </header>
      <div className="adm-cuerpo">
        <label className="solo-lector" htmlFor="rv-buscar">Buscar río, zona o cuenca</label>
        <input id="rv-buscar" className="adm-campo" type="search" placeholder="Buscar río, zona o cuenca" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="adm-chips" role="group" aria-label="Filtro">
          {FILTROS.map(([id, label]) => (
            <button key={id} type="button" className={`adm-chip${filtro === id ? " activo" : ""}`} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{label}</button>
          ))}
        </div>
        <p className="adm-nota">{lista.length} de {rios.length} ríos</p>
        {lista.length === 0 ? (
          <p className="adm-nota adm-centro">Ningún río coincide.</p>
        ) : (
          lista.map(({ rio, total, activos, foco, falta }) => {
            const [etiqueta, fondo, color, borde] = foco
              ? ["Foco crítico", "#fbe3e3", "#9b1c1c", "#c0392b"]
              : falta
                ? ["Faltan datos", "#fcefcf", "#7a4d00", "#d99a1c"]
                : ["Ficha completa", "#dcebfa", "#1f4e7a", "#2f6da8"];
            return (
              <button key={rio.id} type="button" className="adm-item" style={{ borderLeftColor: borde }} onClick={() => alAbrirRio(rio.id)}>
                <span className="adm-item-cuerpo">
                  <b>{rio.nombre}</b>
                  <i>{rio.provincia} · {activos} {activos === 1 ? "activo" : "activos"} · {total} {total === 1 ? "reporte" : "reportes"}</i>
                </span>
                <span className="adm-insignia" style={{ background: fondo, color }}>{etiqueta}</span>
              </button>
            );
          })
        )}
        <p className="adm-nota">"Faltan datos": al río le falta la cuenca, la superficie, la longitud, la vertiente o el uso principal.</p>
      </div>
    </div>
  );
}
