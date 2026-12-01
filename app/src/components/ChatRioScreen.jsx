import { Fragment, useEffect, useRef, useState } from "react";
import { obtenerMensajes, enviarMensaje, borrarMensaje, reportarMensaje, idDeCanal } from "../data/api";
import { esReporteActivo } from "../data/useReports";
import { horaCorta, etiquetaDia } from "../utils/fecha";
import { IconoRio, IconoAlerta } from "./ComunidadScreen";
import { useConfirmar } from "./Confirmacion";

const SEGUNDOS_ACTUALIZAR = 10; // cada cuánto se buscan mensajes nuevos con el chat abierto
const TEXTO_MAXIMO = 1000;
const POR_PAGINA = 30;
// Mensajes que esta persona reportó: se le ocultan de inmediato en este dispositivo.
const REPORTADOS_KEY = "rios_panama_mensajes_reportados";

const coloresAvatar = ["#0a3d47", "#2f6fa5", "#8a5a12", "#1f7a6c", "#6b4c9a", "#b23b3b"];
const colorDe = (autorId) => coloresAvatar[(autorId ?? 0) % coloresAvatar.length];

function leerReportados() {
  try {
    return new Set(JSON.parse(localStorage.getItem(REPORTADOS_KEY)) || []);
  } catch {
    return new Set();
  }
}

// Ordena: los mensajes guardados por id y, al final, los que aún se están enviando.
function ordenar(lista) {
  const reales = lista.filter((m) => typeof m.id === "number").sort((a, b) => a.id - b.id);
  const temporales = lista.filter((m) => typeof m.id !== "number");
  return [...reales, ...temporales];
}

// Junta mensajes sin repetir (por id).
function unir(actuales, nuevos) {
  const ids = new Set(actuales.map((m) => m.id));
  return ordenar([...actuales, ...nuevos.filter((m) => !ids.has(m.id))]);
}

// Chat de un canal de la Comunidad (un río o "General").
export default function ChatRioScreen({ canal, sesion, reports, riosCriticos, onVolver, onVerFicha, onPedirLogin, onSesionVencida, onVisto }) {
  const confirmar = useConfirmar();
  const idCanal = idDeCanal(canal);
  const esGeneral = canal.rioId == null;
  const usuario = sesion?.usuario ?? null;

  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [hayAnteriores, setHayAnteriores] = useState(false);
  const [cargandoAnteriores, setCargandoAnteriores] = useState(false);
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const [menuAbierto, setMenuAbierto] = useState(null); // id del mensaje con el menú "⋯" abierto
  const [reportados, setReportados] = useState(leerReportados);
  const mensajesRef = useRef(mensajes);
  mensajesRef.current = mensajes;

  const critico = !esGeneral && riosCriticos.some((c) => c.rio === canal.nombre);
  const activos = esGeneral ? 0 : reports.filter((r) => r.rio === canal.nombre && esReporteActivo(r)).length;

  function ultimoIdReal(lista = mensajesRef.current) {
    const reales = lista.filter((m) => typeof m.id === "number");
    return reales.length ? reales[reales.length - 1].id : null;
  }

  async function cargarIniciales() {
    setCargando(true);
    setErrorCarga(false);
    try {
      const lista = await obtenerMensajes(idCanal);
      setMensajes(ordenar(lista));
      setHayAnteriores(lista.length === POR_PAGINA);
    } catch {
      setErrorCarga(true);
    } finally {
      setCargando(false);
    }
  }

  async function cargarAnteriores() {
    const primero = mensajes.find((m) => typeof m.id === "number");
    if (!primero) return;
    setCargandoAnteriores(true);
    try {
      const lista = await obtenerMensajes(idCanal, { antesDe: primero.id });
      setMensajes((prev) => unir(prev, lista));
      setHayAnteriores(lista.length === POR_PAGINA);
    } catch {
      setAviso("No se pudieron cargar los mensajes anteriores.");
    } finally {
      setCargandoAnteriores(false);
    }
  }

  // Al abrir el canal: los 30 mensajes más recientes.
  useEffect(() => {
    cargarIniciales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idCanal]);

  // Mientras el chat está abierto (y la pestaña visible), busca mensajes nuevos cada 10 s.
  useEffect(() => {
    const intervalo = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const ultimo = ultimoIdReal();
      try {
        const nuevos = await obtenerMensajes(idCanal, ultimo != null ? { despuesDe: ultimo } : {});
        if (nuevos.length) setMensajes((prev) => unir(prev, nuevos));
      } catch {
        // Sin conexión: se intenta de nuevo en la próxima vuelta.
      }
    }, SEGUNDOS_ACTUALIZAR * 1000);
    return () => clearInterval(intervalo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idCanal]);

  // Lo que se muestra queda marcado como leído.
  useEffect(() => {
    const ultimo = ultimoIdReal(mensajes);
    if (ultimo != null) onVisto(idCanal, ultimo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mensajes]);

  // El aviso (por ejemplo "Vas muy rápido") desaparece solo.
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(""), 5000);
    return () => clearTimeout(t);
  }, [aviso]);

  async function mandar(temporal) {
    try {
      const guardado = await enviarMensaje(idCanal, temporal.texto, sesion.token);
      setMensajes((prev) => unir(prev.filter((m) => m.id !== temporal.id), [{ ...guardado, enviadoAhora: true }]));
    } catch (error) {
      if (error.status === 401) {
        setMensajes((prev) => prev.filter((m) => m.id !== temporal.id));
        setTexto(temporal.texto);
        onSesionVencida();
        return;
      }
      if (error.status >= 400 && error.status < 500) {
        // Datos rechazados o "vas muy rápido": el texto vuelve a la caja para no perderlo.
        setMensajes((prev) => prev.filter((m) => m.id !== temporal.id));
        setTexto(temporal.texto);
        setAviso(error.message);
        return;
      }
      setMensajes((prev) => prev.map((m) => (m.id === temporal.id ? { ...m, estado: "fallo" } : m)));
    }
  }

  function enviar() {
    const limpio = texto.trim();
    if (!limpio) return;
    if (!sesion) {
      onPedirLogin();
      return;
    }
    // Se muestra de inmediato como "Enviando…" mientras responde el servidor.
    const temporal = {
      id: `tmp-${Date.now()}`,
      texto: limpio,
      creadoEn: new Date().toISOString(),
      autorId: usuario.id,
      autorNombre: usuario.nombre,
      estado: "enviando",
    };
    setMensajes((prev) => [...prev, temporal]);
    setTexto("");
    mandar(temporal);
  }

  function reintentar(m) {
    setMensajes((prev) => prev.map((x) => (x.id === m.id ? { ...x, estado: "enviando" } : x)));
    mandar(m);
  }

  async function borrar(m) {
    setMenuAbierto(null);
    const aceptado = await confirmar({
      titulo: "¿Borrar este mensaje?",
      texto: "Esta acción no se puede deshacer.",
      aceptar: "Borrar",
      peligro: true,
    });
    if (!aceptado) return;
    try {
      await borrarMensaje(m.id, sesion.token);
      setMensajes((prev) => prev.filter((x) => x.id !== m.id));
    } catch (error) {
      if (error.status === 401) onSesionVencida();
      else setAviso(error.message);
    }
  }

  async function reportar(m) {
    setMenuAbierto(null);
    const aceptado = await confirmar({
      titulo: "¿Reportar este mensaje como inapropiado?",
      texto: "Dejarás de verlo, y si varias personas lo reportan se ocultará para todos.",
      aceptar: "Reportar",
      peligro: true,
    });
    if (!aceptado) return;
    try {
      await reportarMensaje(m.id, sesion.token);
      const siguientes = new Set(reportados);
      siguientes.add(m.id);
      setReportados(siguientes);
      try {
        localStorage.setItem(REPORTADOS_KEY, JSON.stringify([...siguientes].slice(-500)));
      } catch {
        // Si no se puede guardar, el mensaje solo se oculta en esta sesión.
      }
      setAviso("Gracias por avisar. Ocultamos ese mensaje.");
    } catch (error) {
      if (error.status === 401) onSesionVencida();
      else setAviso(error.message);
    }
  }

  const visibles = mensajes.filter((m) => !reportados.has(m.id));
  const nombreCorto = esGeneral ? "General" : canal.nombre;

  return (
    <div className="screen com-chat">
      <header className="com-chat-header">
        <button type="button" className="com-chat-volver" onClick={onVolver} aria-label="Volver a Comunidad">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className="com-chat-nombre">{nombreCorto}</span>
            {critico && (
              <span className="com-chat-pill">
                <IconoAlerta size={11} />
                Foco crítico
              </span>
            )}
          </div>
          <div className="com-chat-sub">
            {esGeneral
              ? "Campañas, noticias y avisos de todos los ríos"
              : `${canal.provincia ?? ""} · ${canal.total} ${canal.total === 1 ? "mensaje" : "mensajes"} · ${activos} ${activos === 1 ? "reporte activo" : "reportes activos"}`}
          </div>
        </div>
      </header>

      {!esGeneral && (
        <button type="button" className="com-chat-ficha" onClick={() => onVerFicha(canal)}>
          <IconoRio size={15} />
          <span style={{ flex: 1, textAlign: "left" }}>Ver ficha del río: reportes, tendencia y fotos</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      )}

      {/* column-reverse: la conversación arranca abajo (lo más reciente) y se queda ahí al llegar mensajes. */}
      <div className="com-chat-mensajes">
        <div className="com-chat-lista">
          {cargando && <p className="com-chat-estado">Cargando mensajes…</p>}

          {!cargando && errorCarga && (
            <div className="com-chat-estado">
              No se pudieron cargar los mensajes. Revisa tu conexión.
              <button type="button" className="com-chat-pildora" onClick={cargarIniciales}>Reintentar</button>
            </div>
          )}

          {!cargando && !errorCarga && visibles.length === 0 && (
            <div className="com-chat-vacio">
              <span className="com-chat-vacio-icono">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12a8 8 0 0 1-11.8 7L4 20.5l1.5-4.6A8 8 0 1 1 21 12z" />
                  <path d="M8.5 11.5c1-.8 2-.8 3 0s2 .8 3 0" />
                </svg>
              </span>
              <h2>{esGeneral ? "Aún no hay mensajes en General" : `Aún no hay mensajes sobre el ${canal.nombre}`}</h2>
              <p>
                {esGeneral
                  ? "Comparte avisos, campañas de limpieza o dudas sobre la app."
                  : "Sé la primera persona en contar qué está pasando en este río: el color del agua, olores, basura o una jornada de limpieza."}
              </p>
            </div>
          )}

          {!cargando && hayAnteriores && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button type="button" className="com-chat-pildora" onClick={cargarAnteriores} disabled={cargandoAnteriores}>
                {cargandoAnteriores ? "Cargando…" : "Ver mensajes anteriores"}
              </button>
            </div>
          )}

          {visibles.map((m, i) => {
            const dia = etiquetaDia(m.creadoEn);
            const diaAnterior = i > 0 ? etiquetaDia(visibles[i - 1].creadoEn) : null;
            const esMio = usuario && m.autorId === usuario.id;
            const real = typeof m.id === "number";
            return (
              <Fragment key={m.id}>
                {dia !== diaAnterior && (
                  <div className="com-chat-dia">
                    <span />
                    {dia}
                    <span />
                  </div>
                )}

                {esMio ? (
                  <div className="com-msg mio">
                    <div className="com-msg-meta">Tú · {horaCorta(m.creadoEn)}</div>
                    <div className="com-msg-fila">
                      {real && (
                        <button type="button" className="com-msg-opciones" aria-label="Opciones del mensaje" aria-expanded={menuAbierto === m.id} onClick={() => setMenuAbierto(menuAbierto === m.id ? null : m.id)}>⋯</button>
                      )}
                      <div className={`com-burbuja mia${m.estado === "fallo" ? " fallida" : ""}`}>{m.texto}</div>
                    </div>
                    {menuAbierto === m.id && (
                      <div className="com-msg-menu">
                        <button type="button" onClick={() => borrar(m)}>Borrar mensaje</button>
                      </div>
                    )}
                    {m.estado === "enviando" && <div className="com-msg-estado">Enviando…</div>}
                    {m.enviadoAhora && <div className="com-msg-estado ok">✓ Enviado</div>}
                    {m.estado === "fallo" && (
                      <div className="com-msg-estado fallo">
                        No se envió
                        <button type="button" onClick={() => reintentar(m)}>Reintentar</button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="com-msg otro">
                    <span className="com-avatar" style={{ background: colorDe(m.autorId) }} aria-hidden="true">{m.autorIniciales}</span>
                    <div style={{ minWidth: 0 }}>
                      <div className="com-msg-meta">
                        <b>{m.autorNombre}</b> · {horaCorta(m.creadoEn)}
                      </div>
                      <div className="com-msg-fila">
                        <div className="com-burbuja">{m.texto}</div>
                        {usuario && (
                          <button type="button" className="com-msg-opciones" aria-label="Opciones del mensaje" aria-expanded={menuAbierto === m.id} onClick={() => setMenuAbierto(menuAbierto === m.id ? null : m.id)}>⋯</button>
                        )}
                      </div>
                      {menuAbierto === m.id && (
                        <div className="com-msg-menu">
                          <button type="button" onClick={() => reportar(m)}>Reportar mensaje</button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>

      {aviso && <div className="com-chat-aviso" role="status">{aviso}</div>}

      {usuario ? (
        <form
          className="com-chat-caja"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <label htmlFor="mensaje-canal" className="solo-lector">Mensaje para {nombreCorto}</label>
          <div style={{ flex: 1, minWidth: 0 }}>
            <input
              id="mensaje-canal"
              type="text"
              maxLength={TEXTO_MAXIMO}
              placeholder={esGeneral ? "Escribe un mensaje para todos…" : `Escribe sobre el ${canal.nombre}…`}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            {texto.length > TEXTO_MAXIMO - 100 && (
              <div className="com-chat-contador">{texto.length}/{TEXTO_MAXIMO}</div>
            )}
          </div>
          <button type="submit" className="com-chat-enviar" disabled={!texto.trim()} aria-label="Enviar mensaje">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h13" />
              <path d="M13 6l6 6-6 6" />
            </svg>
          </button>
        </form>
      ) : (
        <div className="com-chat-caja columna">
          <button type="button" className="com-chat-login" onClick={onPedirLogin}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Inicia sesión para comentar
          </button>
          <p>Puedes leer las conversaciones sin cuenta.</p>
        </div>
      )}
    </div>
  );
}
