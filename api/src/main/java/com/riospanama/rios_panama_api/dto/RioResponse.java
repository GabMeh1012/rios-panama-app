package com.riospanama.rios_panama_api.dto;

import java.math.BigDecimal;

/**
 * Río tal como lo devuelve la API.
 * lat/lng y la información general (cuenca ... usoPrincipal) vienen de la migración V4
 * y pueden ser null si el río todavía no tiene esos datos.
 */
public record RioResponse(
        Long id,
        String nombre,
        String provincia,
        String corregimiento,
        BigDecimal lat,
        BigDecimal lng,
        String cuenca,
        String superficie,
        String longitud,
        String vertiente,
        String usoPrincipal,
        String fuente) {          // de dónde sale la información general (V17)
}
