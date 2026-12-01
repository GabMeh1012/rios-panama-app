package com.riospanama.rios_panama_api.dto;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Datos que envía React al crear un reporte (POST /api/reportes).
 * Los nombres de los campos son los mismos que usa el formulario NuevoReporteScreen.jsx.
 */
public record ReporteRequest(
        @NotNull(message = "Falta la ubicación del reporte.")
        @DecimalMin(value = "-90", message = "La ubicación no es válida.")
        @DecimalMax(value = "90", message = "La ubicación no es válida.") BigDecimal lat,
        @NotNull(message = "Falta la ubicación del reporte.")
        @DecimalMin(value = "-180", message = "La ubicación no es válida.")
        @DecimalMax(value = "180", message = "La ubicación no es válida.") BigDecimal lng,

        // Nombre del río detectado (puede venir vacío o como "Punto sin identificar").
        String rio,

        // Nombres de los tipos de contaminación, tal como están en la tabla tipos_contaminacion.
        @NotEmpty(message = "Elige al menos un tipo de contaminación.") List<String> tipos,

        // Marcas elegidas + la escrita a mano ("otra marca"). Opcional.
        List<String> marcas,

        @NotNull(message = "Elige la severidad.")
        @Pattern(regexp = "leve|moderado|critico", message = "La severidad no es válida.") String severidad,

        @Size(max = 2000, message = "La descripción puede tener como máximo 2000 caracteres.") String descripcion,

        // Por ahora solo guarda una URL. La subida real de fotos viene después.
        @Size(max = 2000, message = "El enlace de la foto no es válido.") String foto) {
}
