import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import LimiteError from "./components/LimiteError.jsx";
import { ProveedorConfirmacion } from "./components/Confirmacion.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <LimiteError>
      <ProveedorConfirmacion>
        <App />
      </ProveedorConfirmacion>
    </LimiteError>
  </React.StrictMode>
);
