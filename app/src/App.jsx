import { useEffect, useRef, useState } from "react";
import { useReports, esReporteActivo } from "./data/useReports";
import { leerSesion, guardarSesion, borrarSesion, obtenerUsuarioActual, idDeCanal, esCuentaSuspendida } from "./data/api";
import { useComunidad } from "./data/useComunidad";
import { riosConocidos } from "./data/seedReports";
import MapaScreen from "./components/MapaScreen";
import ComunidadScreen from "./components/ComunidadScreen";
import ChatRioScreen from "./components/ChatRioScreen";
import NuevoReporteScreen from "./components/NuevoReporteScreen";
import DetalleScreen from "./components/DetalleScreen";
import LoginScreen from "./components/LoginScreen";
import PerfilScreen from "./components/PerfilScreen";
import RiosScreen from "./components/RiosScreen";
import AppHeader from "./components/AppHeader";
import BottomNav from "./components/BottomNav";
import { useConfirmar } from "./components/Confirmacion";

// Pantallas con el encabezado principal y la barra inferior. Inicio y Mapa
// comparten la pantalla de mapa (cambia el scroll); Ríos, Comunidad y Perfil
// son pantallas propias. El chat ("chat") tiene su propio encabezado, pero
// también muestra la barra inferior.
const PANTALLAS_CON_NAV = ["mapa", "rios", "comunidad", "perfil"];

// Dónde se recuerda qué alertas de la campanita ya se vieron en este dispositivo.
const ALERTAS_VISTAS_KEY = "rios_panama_alertas_vistas";

export default function App() {
  const confirmar = useConfirmar();
  // Sesión real: { token, usuario } o null. Se lee del dispositivo al abrir la
  // app, así la sesión sigue abierta después de recargar (vence a los 7 días).
  const [sesion, setSesion] = useState(() => leerSesion());
  const usuario = sesion?.usuario ?? null;
  const [avisoLogin, setAvisoLogin] = useState(""); // mensaje para la pantalla de login (p. ej. sesión vencida)

  const {
    reports,
    pendientes,
    online,
    servidorDisponible,
    addReport,
    riosCriticos, // ríos con foco crítico (3+ reportes activos), calculados por la API
    tieneFocoCritico,
    cambiarEstado,
    confirmados,
    alternarConfirmacion,
    tendenciaUltimos30Dias,
    regla,
    misReportes,
    cargarMisReportes,
  } = useReports(sesion);
  // Comunidad: canales por río con su último mensaje y los no leídos.
  const { canales, disponible: comunidadDisponible, cargarCanales, marcarVisto } = useComunidad(usuario?.id ?? null);
  const [canalAbierto, setCanalAbierto] = useState(null); // canal del chat abierto
  const [volverDesdeChat, setVolverDesdeChat] = useState("comunidad"); // a dónde regresa la flecha del chat

  const [pantalla, setPantalla] = useState("mapa"); // "mapa" | "rios" | "comunidad" | "chat" | "nuevo" | "detalle" | "login" | "perfil"
  const [seleccionado, setSeleccionado] = useState(null);
  const [volverA, setVolverA] = useState("mapa"); // pantalla a la que regresa la flecha del detalle
  const [destinoPendiente, setDestinoPendiente] = useState(null); // a dónde ir después de iniciar sesión
  const [vista, setVista] = useState("inicio"); // "inicio" | "mapa" (scroll dentro de MapaScreen)
  // Estado del formulario de reporte: null (sin cambios), "cambios" o "enviando".
  const borradorRef = useRef(null);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [alertasAbiertas, setAlertasAbiertas] = useState(false);
  // Ids de los reportes en alerta que ya se vieron al abrir la campanita.
  const [alertasVistas, setAlertasVistas] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(ALERTAS_VISTAS_KEY)) || [];
    } catch {
      return [];
    }
  });
  const [riosNuevosEnPanel, setRiosNuevosEnPanel] = useState([]); // ríos marcados "Nuevo" en el panel abierto

  // Bolita roja de la campanita: solo se muestra si hay reportes activos en
  // ríos con foco crítico que esta persona todavía no ha visto. Al abrir la
  // campanita se marcan como vistos (se recuerda en este dispositivo).
  const nombresCriticos = new Set(riosCriticos.map((c) => c.rio));
  const reportesEnAlerta = reports.filter((r) => nombresCriticos.has(r.rio) && esReporteActivo(r));
  const idsVistos = new Set(alertasVistas);
  const riosConNovedad = [...new Set(reportesEnAlerta.filter((r) => !idsVistos.has(String(r.id))).map((r) => r.rio))];

  function alternarAlertas() {
    setMenuAbierto(false);
    if (!alertasAbiertas) {
      // Se guardan los ríos con novedades para marcarlos como "Nuevo" en el
      // panel que se está abriendo, y luego se marca todo como visto.
      setRiosNuevosEnPanel(riosConNovedad);
      const vistos = reportesEnAlerta.map((r) => String(r.id));
      setAlertasVistas(vistos);
      try {
        localStorage.setItem(ALERTAS_VISTAS_KEY, JSON.stringify(vistos));
      } catch {
        // Si el navegador no deja guardar, la bolita solo se oculta en esta sesión.
      }
    }
    setAlertasAbiertas((v) => !v);
  }

  // Al abrir la app con una sesión guardada, se comprueba con la API que siga
  // siendo válida. Si venció (401), se cierra. Si el servidor no responde, se
  // conserva la sesión para poder seguir usando la app sin conexión.
  useEffect(() => {
    const guardada = leerSesion();
    if (!guardada) return;
    obtenerUsuarioActual(guardada.token)
      .then((usuarioActual) => {
        const actualizada = { token: guardada.token, usuario: usuarioActual };
        guardarSesion(actualizada);
        setSesion(actualizada);
      })
      .catch((error) => {
        if (error.status === 401) cerrarSesion();
        else cuentaSuspendida(error, "mapa"); // un administrador bloqueó la cuenta
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cerrarSesion() {
    borrarSesion();
    setSesion(null);
  }

  // Si la API dice que la cuenta está suspendida, se cierra la sesión y se muestra el aviso
  // en la pantalla de inicio de sesión. Devuelve true si era ese caso.
  function cuentaSuspendida(error, destino) {
    if (!esCuentaSuspendida(error)) return false;
    cerrarSesion();
    pedirLogin(destino, error.message);
    return true;
  }

  // Lleva a la pantalla de login y, al entrar, vuelve a "destino".
  function pedirLogin(destino, aviso = "") {
    setDestinoPendiente(destino);
    setAvisoLogin(aviso);
    setMenuAbierto(false);
    setPantalla("login");
  }

  function verDetalle(report) {
    setSeleccionado(report);
    // Desde el chat, la flecha del detalle vuelve al chat.
    setVolverA(PANTALLAS_CON_NAV.includes(pantalla) || pantalla === "chat" ? pantalla : "mapa");
    setPantalla("detalle");
  }

  // ----- Comunidad -----

  // Abre el chat de un canal. "desde" es la pantalla a la que vuelve la flecha.
  function abrirCanal(canal, desde = pantalla) {
    // Ficha abierta desde el chat de este mismo río: se vuelve a ese chat, sin
    // apilar otro. Si no, la flecha alternaría entre la ficha y el chat sin fin.
    if (desde === "detalle" && volverA === "chat" && canalAbierto && idDeCanal(canalAbierto) === idDeCanal(canal)) {
      setPantalla("chat");
      return;
    }
    setCanalAbierto(canal);
    setVolverDesdeChat(desde === "detalle" || desde === "mapa" ? desde : "comunidad");
    setMenuAbierto(false);
    setAlertasAbiertas(false);
    setPantalla("chat");
  }

  function cerrarChat() {
    cargarCanales(); // actualiza los no leídos y el último mensaje de la lista
    setPantalla(volverDesdeChat);
  }

  // "Ver ficha del río" desde el chat.
  function verFichaDelCanal(canal) {
    // Si el chat se abrió desde la ficha de este río, se regresa a esa misma ficha.
    if (volverDesdeChat === "detalle") {
      cerrarChat();
      return;
    }
    const conocido = riosConocidos.find((r) => r.rio === canal.nombre);
    verRio({
      rio: canal.nombre,
      provincia: canal.provincia,
      corregimiento: conocido?.corregimiento,
      lat: conocido?.lat ?? 8.98,
      lng: conocido?.lng ?? -79.52,
    });
  }

  // Canal del río que se está viendo en el detalle (null si no tiene, p. ej. "Punto sin identificar").
  const canalDelDetalle = seleccionado ? canales.find((c) => c.rioId != null && c.nombre === seleccionado.rio) ?? null : null;

  // Últimos 3 mensajes de cualquier canal, para la vista previa en Inicio.
  const ultimosMensajes = canales
    .filter((c) => c.ultimo)
    .map((c) => ({ ...c.ultimo, canal: c }))
    .sort((a, b) => b.id - a.id)
    .slice(0, 3);

  // Abre la ficha de un río desde el directorio "Ríos": usa su reporte más
  // reciente, o una ficha sin reportes si todavía nadie lo ha reportado.
  function verRio(rio) {
    const masReciente = reports
      .filter((r) => r.rio === rio.rio)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
    verDetalle(
      masReciente || {
        sinReportes: true,
        rio: rio.rio,
        provincia: rio.provincia,
        corregimiento: rio.corregimiento,
        lat: rio.lat,
        lng: rio.lng,
      }
    );
  }

  // Sube la foto y crea el reporte. La API lo liga al usuario de la sesión, así
  // "Mis reportes" funciona aunque se recargue la página.
  // Devuelve null si salió bien, o el mensaje de error para mostrarlo en el formulario.
  async function guardarReporte(datos) {
    try {
      const nuevo = await addReport(datos);
      if (nuevo.sinConexion) {
        setPantalla("mapa");
      } else {
        verDetalle(nuevo);
      }
      return null;
    } catch (error) {
      if (cuentaSuspendida(error, "mapa")) return null;
      if (error.status === 401) {
        // La sesión venció: el reporte (con su foto) quedó guardado como pendiente
        // y se enviará solo al volver a iniciar sesión.
        cerrarSesion();
        pedirLogin("mapa", "Tu sesión venció. Inicia sesión de nuevo: tu reporte quedó guardado y se enviará al entrar.");
        return null;
      }
      // La API rechazó la foto o los datos: se muestra su mensaje en el formulario.
      return error.message || "No se pudo guardar el reporte. Revisa los datos e inténtalo de nuevo.";
    }
  }

  // "Escalar a autoridad" y "Yo también" requieren iniciar sesión y se guardan en la
  // base de datos. Después del login se vuelve al mismo detalle. Devuelven null si
  // salió bien, o el mensaje de error para mostrarlo.
  function sesionVencidaEnDetalle() {
    cerrarSesion();
    pedirLogin("detalle", "Tu sesión venció. Inicia sesión de nuevo.");
  }

  async function handleCambiarEstado(id, estado) {
    if (!usuario) {
      pedirLogin("detalle", "Inicia sesión para enviar este reporte a la autoridad.");
      return null;
    }
    try {
      const actualizado = await cambiarEstado(id, estado);
      setSeleccionado((prev) => (prev && prev.id === id ? { ...prev, estado: actualizado.estado } : prev));
      return null;
    } catch (error) {
      if (cuentaSuspendida(error, "mapa")) return null;
      if (error.status === 401) {
        sesionVencidaEnDetalle();
        return null;
      }
      return error.message || "No se pudo cambiar el estado. Inténtalo de nuevo.";
    }
  }

  async function handleConfirmar(id) {
    if (!usuario) {
      pedirLogin("detalle", "Inicia sesión para confirmar este reporte.");
      return null;
    }
    try {
      const resultado = await alternarConfirmacion(id);
      setSeleccionado((prev) => (prev && prev.id === id ? { ...prev, confirmaciones: resultado.confirmaciones } : prev));
      return null;
    } catch (error) {
      if (cuentaSuspendida(error, "mapa")) return null;
      if (error.status === 401) {
        sesionVencidaEnDetalle();
        return null;
      }
      return error.message || "No se pudo guardar tu confirmación. Inténtalo de nuevo.";
    }
  }

  function irLogin() {
    setMenuAbierto(false);
    setAvisoLogin("");
    setPantalla("login");
  }

  function irNuevoReporte() {
    if (!usuario) {
      pedirLogin("nuevo");
      return;
    }
    setPantalla("nuevo");
  }

  // Flecha ← de las pantallas sin barra inferior. En "Nuevo reporte" pregunta antes
  // de salir si hay datos escritos, para no perderlos por accidente.
  async function volverAtras() {
    if (pantalla === "nuevo" && borradorRef.current) {
      const salir = await confirmar(
        borradorRef.current === "enviando"
          ? {
              titulo: "Tu reporte se está enviando",
              texto: "Si sales ahora, no verás si hubo un error.",
              cancelar: "Esperar",
              aceptar: "Salir",
              peligro: true,
            }
          : {
              titulo: "¿Salir sin enviar el reporte?",
              texto: "Se perderá lo que llenaste.",
              cancelar: "Seguir editando",
              aceptar: "Salir",
              peligro: true,
            }
      );
      // Si el reporte terminó de enviarse con el pop-up abierto, la app ya cambió de pantalla.
      if (!salir || !borradorRef.current) return;
    }
    setPantalla(pantalla === "detalle" ? volverA : "mapa");
  }

  // Navega a una de las pestañas del menú/barra inferior. Ríos, Comunidad y
  // Perfil son pantallas propias; Inicio y Mapa viven dentro de MapaScreen y
  // solo cambian el scroll (vista).
  function irTab(tab) {
    setMenuAbierto(false);
    setAlertasAbiertas(false);
    if (tab === "rios") {
      setPantalla("rios");
      return;
    }
    if (tab === "comunidad") {
      cargarCanales();
      setPantalla("comunidad");
      return;
    }
    if (tab === "perfil") {
      if (!usuario) {
        pedirLogin("perfil");
        return;
      }
      cargarMisReportes(); // trae los cambios de estado hechos desde el panel
      setPantalla("perfil");
      return;
    }
    setVista(tab);
    setPantalla("mapa");
  }

  // Recibe { token, usuario } de la API (registro o inicio de sesión) y lo
  // guarda en el dispositivo para mantener la sesión abierta.
  function handleLogin(nuevaSesion) {
    guardarSesion(nuevaSesion);
    setSesion(nuevaSesion);
    setAvisoLogin("");
    if (destinoPendiente) {
      setPantalla(destinoPendiente);
      setDestinoPendiente(null);
    } else {
      setPantalla("mapa");
    }
  }

  function handleLogout() {
    cerrarSesion();
    setMenuAbierto(false);
    setPantalla("mapa");
    setVista("inicio");
  }

  const titulos = {
    nuevo: "Nuevo reporte",
    detalle: seleccionado?.sinReportes ? "Ficha del río" : "Detalle del reporte",
    login: "Iniciar sesión",
  };
  const mostrarNav = PANTALLAS_CON_NAV.includes(pantalla);
  const enChat = pantalla === "chat" && canalAbierto;

  return (
    <div className="phone">
      {enChat ? null : mostrarNav ? (
        <AppHeader
          usuario={usuario}
          riosCriticos={riosCriticos}
          hayAlertasNuevas={riosConNovedad.length > 0}
          riosNuevos={riosNuevosEnPanel}
          menuAbierto={menuAbierto}
          alertasAbiertas={alertasAbiertas}
          onToggleMenu={() => {
            setMenuAbierto((v) => !v);
            setAlertasAbiertas(false);
          }}
          onToggleAlertas={alternarAlertas}
          onIrTab={irTab}
          onIrLogin={irLogin}
          onLogout={handleLogout}
        />
      ) : (
        <div className="topbar">
          <button onClick={volverAtras} aria-label="Volver">←</button>
          <span>{titulos[pantalla]}</span>
        </div>
      )}

      {!online && (
        <div style={{ background: "var(--amber-bg)", color: "var(--amber)", fontSize: 12, textAlign: "center", padding: "6px 0" }}>
          Sin conexión{pendientes.length > 0 ? ` · ${pendientes.length} reporte(s) por sincronizar` : ""}
        </div>
      )}

      {online && !servidorDisponible && (
        <div style={{ background: "var(--amber-bg)", color: "var(--amber)", fontSize: 12, textAlign: "center", padding: "6px 0" }}>
          No se pudo conectar con el servidor · datos de ejemplo
          {pendientes.length > 0 ? ` · ${pendientes.length} reporte(s) por enviar` : ""}
        </div>
      )}

      {pantalla === "mapa" && (
        <MapaScreen
          reports={reports}
          usuario={usuario}
          vista={vista}
          ultimosMensajes={ultimosMensajes}
          onSelect={verDetalle}
          onNuevoReporte={irNuevoReporte}
          onVerComunidad={() => irTab("comunidad")}
          onAbrirCanal={(canal) => abrirCanal(canal, "mapa")}
        />
      )}

      {pantalla === "rios" && <RiosScreen reports={reports} riosCriticos={riosCriticos} onVerRio={verRio} />}

      {pantalla === "comunidad" && (
        <ComunidadScreen
          canales={canales}
          riosCriticos={riosCriticos}
          usuario={usuario}
          disponible={comunidadDisponible}
          onAbrirCanal={(canal) => abrirCanal(canal, "comunidad")}
          onReintentar={cargarCanales}
        />
      )}

      {enChat && (
        <ChatRioScreen
          key={canalAbierto.rioId ?? 0}
          canal={canalAbierto}
          sesion={sesion}
          reports={reports}
          riosCriticos={riosCriticos}
          onVolver={cerrarChat}
          onVerFicha={verFichaDelCanal}
          onPedirLogin={() => pedirLogin("chat", "Inicia sesión para escribir en la Comunidad.")}
          onSesionVencida={() => {
            cerrarSesion();
            pedirLogin("chat", "Tu sesión venció. Inicia sesión de nuevo para enviar tu mensaje.");
          }}
          onVisto={marcarVisto}
        />
      )}

      {pantalla === "perfil" && (
        <PerfilScreen
          usuario={usuario}
          misReportes={misReportes}
          onVerReporte={verDetalle}
          onLogout={handleLogout}
          onIrLogin={irLogin}
        />
      )}

      {pantalla === "login" && (
        <LoginScreen
          aviso={avisoLogin}
          onBack={() => {
            setDestinoPendiente(null);
            setAvisoLogin("");
            setPantalla("mapa");
          }}
          onLogin={handleLogin}
        />
      )}

      {pantalla === "nuevo" && (
        <NuevoReporteScreen onGuardar={guardarReporte} borradorRef={borradorRef} />
      )}

      {pantalla === "detalle" && seleccionado && (
        <DetalleScreen
          report={seleccionado}
          reports={reports}
          focoCritico={tieneFocoCritico(seleccionado.rio)}
          tendencia={tendenciaUltimos30Dias(seleccionado.rio)}
          usuario={usuario}
          token={sesion?.token ?? null}
          regla={regla}
          onCambiarEstado={handleCambiarEstado}
          confirmado={confirmados.includes(seleccionado.id)}
          onConfirmar={handleConfirmar}
          onNuevoReporte={irNuevoReporte}
          canal={canalDelDetalle}
          onAbrirChat={(canal) => abrirCanal(canal, "detalle")}
        />
      )}

      {(mostrarNav || enChat) && (
        <BottomNav
          activo={pantalla === "mapa" ? vista : enChat ? "comunidad" : pantalla}
          onSelect={irTab}
        />
      )}
    </div>
  );
}
