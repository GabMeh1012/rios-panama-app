// Punto de entrada del panel de administración (admin.html).
import React from "react";
import ReactDOM from "react-dom/client";
import "leaflet/dist/leaflet.css";
import AdminApp from "./AdminApp.jsx";
import LimiteError from "../components/LimiteError.jsx";
import { ProveedorConfirmacion } from "../components/Confirmacion.jsx";
import "./admin.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <LimiteError>
      <ProveedorConfirmacion>
        <AdminApp />
      </ProveedorConfirmacion>
    </LimiteError>
  </React.StrictMode>
);
