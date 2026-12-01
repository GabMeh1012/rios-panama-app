import { useEffect, useMemo, useState } from "react";
import { Marker, Polyline, Tooltip, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { riosTrazos, COLOR_RIO } from "../data/riosTrazos";

// Con el mapa más alejado que esto, los nombres de los ríos de la ciudad se encimarían.
const ZOOM_NOMBRES = 13;

const etiquetas = Object.fromEntries(
  Object.keys(riosTrazos).map((rio) => [
    rio,
    new L.DivIcon({
      className: "",
      iconSize: [0, 0],
      html: `<span style="position:absolute;transform:translate(-50%,8px);white-space:nowrap;font-weight:700;font-size:11px;color:#0a3d47;background:rgba(255,255,255,.92);border:1px solid ${COLOR_RIO};border-radius:8px;padding:1px 6px">${rio}</span>`,
    }),
  ])
);

// Punto del río que se ve en el mapa y está más cerca de su centro: ahí va el nombre.
function puntoVisible(map, tramos) {
  const vista = map.getBounds().pad(-0.12);
  const centro = map.getCenter();
  let mejor = null;
  let menor = Infinity;
  for (const p of tramos.flat()) {
    if (!vista.contains(p)) continue;
    const d = centro.distanceTo(p);
    if (d < menor) {
      menor = d;
      mejor = p;
    }
  }
  return mejor;
}

// Dibuja los ríos registrados en el mapa del formulario. `enfocado` es el río elegido
// en la lista: el mapa se acerca a él y se resalta. No marca ningún punto.
export default function RiosEnMapa({ enfocado }) {
  const map = useMap();
  const [vista, setVista] = useState(0);
  useMapEvents({ moveend: () => setVista((v) => v + 1) });

  useEffect(() => {
    if (enfocado && riosTrazos[enfocado]) {
      map.fitBounds(riosTrazos[enfocado].flat(), { padding: [24, 24], animate: false });
    }
  }, [enfocado, map]);

  const nombres = useMemo(
    () =>
      Object.entries(riosTrazos)
        .filter(([rio]) => rio === enfocado || (map.getZoom() >= ZOOM_NOMBRES && !enfocado) || map.getZoom() >= ZOOM_NOMBRES + 1)
        .map(([rio, tramos]) => [rio, puntoVisible(map, tramos)])
        .filter(([, punto]) => punto),
    // "vista" cambia cada vez que el mapa se mueve.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vista, enfocado, map]
  );

  return (
    <>
      {Object.entries(riosTrazos).map(([rio, tramos]) => (
        <Polyline
          key={rio}
          positions={tramos}
          pathOptions={{ color: COLOR_RIO, weight: rio === enfocado ? 5 : 3, opacity: enfocado && rio !== enfocado ? 0.5 : 0.9 }}
        >
          <Tooltip sticky>{rio}</Tooltip>
        </Polyline>
      ))}
      {nombres.map(([rio, punto]) => (
        <Marker key={rio} position={punto} icon={etiquetas[rio]} interactive={false} keyboard={false} />
      ))}
    </>
  );
}
