package com.riospanama.rios_panama_api.dto;

/**
 * Resumen de un canal para la lista de la Comunidad.
 * rioId null = canal "General". ultimo es null si el canal no tiene mensajes.
 * noLeidos: mensajes de otras personas posteriores al último que la app marcó como visto.
 */
public record CanalResponse(
        Long rioId,
        String nombre,
        String provincia,
        long total,
        long noLeidos,
        MensajeResponse ultimo) {
}
