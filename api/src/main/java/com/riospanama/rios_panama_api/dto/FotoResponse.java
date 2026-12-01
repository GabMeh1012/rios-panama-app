package com.riospanama.rios_panama_api.dto;

/** Foto ya guardada: su enlace público, cuánto pesa (bytes) y su tamaño en píxeles. */
public record FotoResponse(String url, long bytes, int ancho, int alto) {
}
