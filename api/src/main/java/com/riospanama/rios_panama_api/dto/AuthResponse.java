package com.riospanama.rios_panama_api.dto;

/**
 * Respuesta al registrarse o iniciar sesión: el token de sesión (JWT) y los datos del usuario.
 * La app guarda el token y lo envía en la cabecera "Authorization: Bearer <token>".
 */
public record AuthResponse(String token, UsuarioResponse usuario) {
}
