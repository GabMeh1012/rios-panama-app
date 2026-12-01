package com.riospanama.rios_panama_api.dto;

/**
 * Un mensaje de la Comunidad tal como lo recibe la app.
 * creadoEn va en formato ISO-8601 (por ejemplo "2026-11-27T14:05:00Z").
 * rioId null = canal "General". autorId null = autor eliminado.
 */
public record MensajeResponse(
        Long id,
        String texto,
        String creadoEn,
        Long autorId,
        String autorNombre,
        String autorIniciales,
        Long rioId) {
}
