import { useState } from "react";
import { Hoja } from "../componentes";
import { MOTIVOS_RECHAZO, MOTIVO_MAXIMO } from "../util";

// Pide el motivo del rechazo (obligatorio): uno de la lista o uno escrito.
// alConfirmar(motivo) puede ser asíncrona; mientras se envía, los botones se desactivan.
export default function MotivoRechazo({ cantidad = 1, alConfirmar, alCerrar }) {
  const [otro, setOtro] = useState(false);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(motivo) {
    if (enviando || !motivo.trim()) return;
    setEnviando(true);
    await alConfirmar(motivo.trim());
    setEnviando(false);
  }

  return (
    <Hoja titulo={cantidad === 1 ? "¿Por qué se rechaza?" : `¿Por qué se rechazan ${cantidad} reportes?`} alCerrar={alCerrar}>
      <p className="adm-nota">El motivo queda en el historial y lo ve quien creó el reporte. El reporte deja de mostrarse al público.</p>
      {!otro ? (
        <>
          {MOTIVOS_RECHAZO.map((m) => (
            <button key={m} type="button" className="adm-btn secundario izquierda" disabled={enviando} onClick={() => enviar(m)}>{m}</button>
          ))}
          <button type="button" className="adm-btn secundario izquierda" disabled={enviando} onClick={() => setOtro(true)}>Otro motivo…</button>
        </>
      ) : (
        <>
          <label className="adm-etiqueta" htmlFor="motivo-otro">Escribe el motivo</label>
          <textarea id="motivo-otro" className="adm-campo" rows={3} maxLength={MOTIVO_MAXIMO} value={texto}
            onChange={(e) => setTexto(e.target.value)} autoFocus />
          <p className="adm-nota">{texto.length} / {MOTIVO_MAXIMO}</p>
          <button type="button" className="adm-btn peligro" disabled={enviando || !texto.trim()} onClick={() => enviar(texto)}>
            {enviando ? "Rechazando…" : "Rechazar"}
          </button>
        </>
      )}
      <button type="button" className="adm-enlace" disabled={enviando} onClick={alCerrar}>Cancelar</button>
    </Hoja>
  );
}
