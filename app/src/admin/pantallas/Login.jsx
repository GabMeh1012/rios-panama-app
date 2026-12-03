import { useState } from "react";
import { api } from "../apiAdmin";

// Acceso al panel con la misma cuenta de la app. Solo entran cuentas con el rol ADMIN.
export default function Login({ aviso, alEntrar }) {
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [mantener, setMantener] = useState(true);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    if (enviando) return;
    if (!correo.trim() || !clave) {
      setError("Escribe tu correo y tu contraseña para entrar.");
      return;
    }
    setError("");
    setEnviando(true);
    try {
      const sesion = await api.login(correo.trim(), clave);
      if (sesion.usuario?.rol !== "ADMIN") {
        setError("Esta cuenta no tiene acceso al panel. Pide a un administrador que te dé el rol.");
        return;
      }
      alEntrar(sesion, mantener);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="adm-login">
      <div className="adm-login-portada">
        <div className="adm-login-marca">Ríos PTY</div>
        <div>Panel de administración</div>
      </div>
      <form className="adm-login-form" onSubmit={entrar} noValidate>
        <div>
          <h1 className="adm-sec" style={{ fontSize: 22 }}>Acceso administrador</h1>
          <p className="adm-nota">Solo para cuentas autorizadas del equipo. Usa tu cuenta de la app Ríos PTY.</p>
        </div>
        {aviso && <p className="adm-alerta" role="status">{aviso}</p>}
        <div>
          <label className="adm-etiqueta" htmlFor="lg-correo">Correo</label>
          <input id="lg-correo" className="adm-campo" type="email" autoComplete="email" placeholder="nombre@correo.com"
            maxLength={255} value={correo} onChange={(e) => setCorreo(e.target.value)} />
        </div>
        <div>
          <label className="adm-etiqueta" htmlFor="lg-clave">Contraseña</label>
          <input id="lg-clave" className="adm-campo" type="password" autoComplete="current-password" placeholder="Contraseña"
            maxLength={64} value={clave} onChange={(e) => setClave(e.target.value)} />
        </div>
        <label className="adm-casilla-texto">
          <input type="checkbox" checked={mantener} onChange={(e) => setMantener(e.target.checked)} />
          Mantener la sesión iniciada en este dispositivo
        </label>
        {error && <p className="adm-alerta" role="alert">{error}</p>}
        <button className="adm-btn" type="submit" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
        <p className="adm-nota" style={{ borderTop: "1px solid var(--adm-borde)", paddingTop: 12 }}>
          ¿Olvidaste tu contraseña? Pide ayuda a otro administrador del equipo.
        </p>
      </form>
    </div>
  );
}
