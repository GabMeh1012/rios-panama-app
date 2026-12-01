package com.riospanama.rios_panama_api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Datos para crear un río (POST /api/rios). */
public record RioRequest(
        @NotBlank(message = "Ingresa el nombre del río.")
        @Size(max = 120, message = "El nombre puede tener como máximo 120 caracteres.") String nombre,
        @Size(max = 120, message = "La provincia puede tener como máximo 120 caracteres.") String provincia,
        @Size(max = 120, message = "El corregimiento puede tener como máximo 120 caracteres.") String corregimiento) {
}
