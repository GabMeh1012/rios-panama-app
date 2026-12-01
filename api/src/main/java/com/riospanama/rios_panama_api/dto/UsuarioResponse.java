package com.riospanama.rios_panama_api.dto;

/** Datos públicos de un usuario. Nunca incluye la contraseña ni su hash. */
public record UsuarioResponse(Long id, String nombre, String correo, String rol) {
}
