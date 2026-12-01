import { useState } from "react";
import rioHero from "../assets/rio-hero-login.jpg";
import { registrar, iniciarSesion, reglasClave, claveEsValida } from "../data/api";

const CORREO_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Inicio de sesión y registro reales: los datos se validan en la API
// (Spring Boot) y la contraseña se guarda cifrada en la base de datos.
// "aviso" es un mensaje opcional (por ejemplo: "Tu sesión venció").
export default function LoginScreen({ onBack, onLogin, aviso }) {
  const [modo, setModo] = useState("login"); // "login" | "registro"
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  function cambiarModo(nuevo) {
    setModo(nuevo);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (enviando) return;

    // Revisión rápida en el teléfono/navegador. La revisión que cuenta es la de la API.
    if (modo === "registro" && !nombre.trim()) {
      setError("Ingresa tu nombre completo.");
      return;
    }
    if (!correo.trim() || !clave) {
      setError("Ingresa tu correo y contraseña.");
      return;
    }
    if (!CORREO_VALIDO.test(correo.trim())) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    if (modo === "registro" && !claveEsValida(clave)) {
      setError("La contraseña no cumple todos los requisitos de la lista.");
      return;
    }

    setError("");
    setEnviando(true);
    try {
      const sesion =
        modo === "registro"
          ? await registrar({ nombre: nombre.trim(), correo: correo.trim(), clave })
          : await iniciarSesion({ correo: correo.trim(), clave });
      onLogin(sesion);
    } catch (err) {
      // Mensaje que manda la API, por ejemplo "Correo o contraseña incorrectos"
      // o "Ya existe una cuenta con ese correo."
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="screen">
      {/* Foto real de un río, con el mismo degradado de antes para que el
          texto "Ríos PTY" siga siendo legible encima. */}
      <div style={{ position: "relative", height: 200, overflow: "hidden" }}>
        <img
          src={rioHero}
          alt="Río panameño rodeado de vegetación"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, #fff 2%, rgba(10,40,45,.15) 40%, rgba(6,25,28,.55) 100%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, textAlign: "center" }}>
          <div className="logo-type" style={{ fontSize: 30, color: "#fff", textShadow: "0 2px 14px rgba(6,30,34,.45)" }}>
            Ríos PTY
          </div>
          <div style={{ color: "#f1fbf8", fontSize: 12, marginTop: 3, textShadow: "0 1px 6px rgba(6,30,34,.4)" }}>
            Cuida los ríos de Panamá, repórtalos
          </div>
        </div>
      </div>

      <form className="form-section" style={{ paddingTop: 10 }} onSubmit={handleSubmit} noValidate>
        {aviso && (
          <div
            role="status"
            style={{
              background: "var(--amber-bg)",
              color: "var(--amber)",
              fontSize: 12,
              borderRadius: 10,
              padding: "8px 10px",
              marginBottom: 12,
            }}
          >
            {aviso}
          </div>
        )}

        <div className="brand-tabs" style={{ margin: "0 0 16px" }}>
          <button
            type="button"
            className={`brand-tab ${modo === "login" ? "active" : ""}`}
            style={{ flex: 1, textAlign: "center" }}
            onClick={() => cambiarModo("login")}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            className={`brand-tab ${modo === "registro" ? "active" : ""}`}
            style={{ flex: 1, textAlign: "center" }}
            onClick={() => cambiarModo("registro")}
          >
            Crear cuenta
          </button>
        </div>

        {modo === "registro" && (
          <>
            <label className="field-label" htmlFor="login-nombre">Nombre completo</label>
            <input
              id="login-nombre"
              className="field"
              placeholder="Tu nombre y apellido"
              autoComplete="name"
              maxLength={120}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </>
        )}

        <label className="field-label" htmlFor="login-correo">Correo electrónico</label>
        <input
          id="login-correo"
          className="field"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nombre@correo.com"
          maxLength={255}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />

        <label className="field-label" htmlFor="login-clave">Contraseña</label>
        <input
          id="login-clave"
          className="field"
          type="password"
          autoComplete={modo === "registro" ? "new-password" : "current-password"}
          placeholder="••••••••"
          maxLength={64}
          value={clave}
          onChange={(e) => setClave(e.target.value)}
        />

        {/* Requisitos de la contraseña: se marcan a medida que se cumplen. */}
        {modo === "registro" && (
          <ul style={{ listStyle: "none", padding: 0, margin: "-4px 0 14px", fontSize: 11.5 }}>
            {reglasClave.map((regla) => {
              const cumple = regla.cumple(clave);
              return (
                <li
                  key={regla.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 3,
                    color: cumple ? "var(--teal)" : "var(--text-secondary)",
                    fontWeight: cumple ? 600 : 400,
                  }}
                >
                  <span aria-label={cumple ? "cumplido" : "pendiente"}>{cumple ? "✓" : "○"}</span>
                  {regla.texto}
                </li>
              );
            })}
          </ul>
        )}

        {error && <p className="error-text" role="alert">{error}</p>}

        <button className="submit-btn" type="submit" disabled={enviando}>
          {enviando ? "Un momento..." : modo === "registro" ? "Crear cuenta" : "Iniciar sesión"}
        </button>

        <div style={{ textAlign: "center", fontSize: 12, color: "var(--teal)", fontWeight: 600, marginTop: 18 }}>
          <button
            type="button"
            onClick={onBack}
            style={{ background: "none", border: "none", color: "inherit", font: "inherit", cursor: "pointer" }}
          >
            Explorar sin iniciar sesión
          </button>
        </div>
      </form>
    </div>
  );
}
