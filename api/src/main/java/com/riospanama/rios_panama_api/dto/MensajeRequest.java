package com.riospanama.rios_panama_api.dto;

/** Datos para publicar un mensaje en un canal (POST /api/comunidad/canales/{rioId}/mensajes). */
public record MensajeRequest(String texto) {
}
