import { useEffect, useRef, useState } from "react";
import { obtenerCanales } from "./api";

// Dónde se recuerda, en este dispositivo, el último mensaje visto de cada canal
// (para contar los "no leídos"): { idCanal: idDelÚltimoMensajeVisto }.
const VISTOS_KEY = "rios_panama_canales_vistos";

function leerVistos() {
  try {
    return JSON.parse(localStorage.getItem(VISTOS_KEY)) || {};
  } catch {
    return {};
  }
}

// Canales de la Comunidad (General + un canal por río) con su último mensaje,
// total y mensajes no leídos. usuarioId: el de la sesión (o null).
export function useComunidad(usuarioId) {
  const [canales, setCanales] = useState([]);
  const [disponible, setDisponible] = useState(true);
  const vistosRef = useRef(leerVistos());

  async function cargarCanales() {
    try {
      setCanales(await obtenerCanales(vistosRef.current, usuarioId));
      setDisponible(true);
    } catch {
      setDisponible(false);
    }
  }

  // Marca como leído un canal hasta el mensaje "ultimoId".
  function marcarVisto(idCanal, ultimoId) {
    if (!ultimoId || ultimoId <= (vistosRef.current[idCanal] || 0)) return;
    vistosRef.current = { ...vistosRef.current, [idCanal]: ultimoId };
    try {
      localStorage.setItem(VISTOS_KEY, JSON.stringify(vistosRef.current));
    } catch {
      // Si el navegador no deja guardar, los no leídos solo se recuerdan en esta sesión.
    }
    setCanales((prev) => prev.map((c) => ((c.rioId ?? 0) === idCanal ? { ...c, noLeidos: 0 } : c)));
  }

  useEffect(() => {
    cargarCanales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarioId]);

  return { canales, disponible, cargarCanales, marcarVisto };
}
