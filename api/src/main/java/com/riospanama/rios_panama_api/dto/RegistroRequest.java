package com.riospanama.rios_panama_api.dto;

/**
 * Datos para crear una cuenta (POST /api/auth/registro).
 * Las reglas (correo válido, contraseña segura...) se revisan en AuthService
 * para poder devolver un mensaje claro de qué falta.
 */
public record RegistroRequest(String nombre, String correo, String clave) {
}
