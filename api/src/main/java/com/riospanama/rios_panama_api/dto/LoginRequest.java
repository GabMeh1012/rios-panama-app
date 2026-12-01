package com.riospanama.rios_panama_api.dto;

/** Datos para iniciar sesión (POST /api/auth/login). */
public record LoginRequest(String correo, String clave) {
}
