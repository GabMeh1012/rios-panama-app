import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const ContextoConfirmar = createContext(null);

// Pop-up de confirmación de la app (reemplaza al window.confirm del navegador).
//   const confirmar = useConfirmar();
//   if (!(await confirmar({ titulo, texto, aceptar, cancelar, peligro }))) return;
// peligro: true pinta de rojo el botón de aceptar (borrar, descartar...).
export function useConfirmar() {
  return useContext(ContextoConfirmar);
}

export function ProveedorConfirmacion({ children }) {
  const [pedido, setPedido] = useState(null);
  const pedidoRef = useRef(null);
  const dialogoRef = useRef(null);

  const confirmar = useCallback(
    (opciones) =>
      new Promise((resolver) => {
        if (pedidoRef.current) {
          resolver(false); // ya hay un pop-up abierto
          return;
        }
        pedidoRef.current = { ...opciones, resolver };
        setPedido(pedidoRef.current);
      }),
    []
  );

  // showModal bloquea el resto de la pantalla y mantiene el foco dentro del pop-up.
  useEffect(() => {
    if (pedido && !dialogoRef.current.open) dialogoRef.current.showModal();
  }, [pedido]);

  function responder(valor) {
    const actual = pedidoRef.current;
    if (!actual) return;
    pedidoRef.current = null;
    dialogoRef.current?.close();
    setPedido(null);
    actual.resolver(valor);
  }

  return (
    <ContextoConfirmar.Provider value={confirmar}>
      {children}
      {pedido && (
        <dialog
          ref={dialogoRef}
          className="popup"
          aria-labelledby="popup-titulo"
          aria-describedby="popup-texto"
          onCancel={(e) => {
            e.preventDefault(); // tecla Esc o botón atrás de Android
            responder(false);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) responder(false); // toque fuera del pop-up
          }}
        >
          <div className="popup-contenido">
            <div className={`popup-icono${pedido.peligro ? " peligro" : ""}`} aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {pedido.peligro ? (
                  <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                ) : (
                  <path d="M12 8v5M12 16.5h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
                )}
              </svg>
            </div>
            <h2 id="popup-titulo" className="popup-titulo">{pedido.titulo}</h2>
            <p id="popup-texto" className="popup-texto">{pedido.texto}</p>
            <div className="popup-botones">
              {/* La opción segura va primero: es la que recibe el foco al abrir. */}
              <button type="button" className="popup-btn" onClick={() => responder(false)}>
                {pedido.cancelar ?? "Cancelar"}
              </button>
              <button type="button" className={`popup-btn principal${pedido.peligro ? " peligro" : ""}`} onClick={() => responder(true)}>
                {pedido.aceptar ?? "Aceptar"}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </ContextoConfirmar.Provider>
  );
}
