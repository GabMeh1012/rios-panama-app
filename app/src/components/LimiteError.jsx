import { Component } from "react";

// Si una pantalla falla, muestra un aviso con un botón para recargar, en vez de
// dejar toda la app en blanco.
export default class LimiteError extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(error, info) {
    console.error("Error en la pantalla:", error, info.componentStack);
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <div className="phone">
        <div role="alert" style={{ padding: "60px 24px", textAlign: "center" }}>
          <div className="card-title" style={{ fontSize: 17 }}>Algo salió mal</div>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            No pudimos mostrar esta pantalla. Recarga la app para continuar.
          </p>
          <button className="submit-btn" onClick={() => window.location.reload()}>Recargar la app</button>
        </div>
      </div>
    );
  }
}
