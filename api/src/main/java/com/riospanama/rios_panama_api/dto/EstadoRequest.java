package com.riospanama.rios_panama_api.dto;

/** Nuevo estado de un reporte (PATCH /api/reportes/{id}/estado): "enviado a autoridad" o "atendido". */
public record EstadoRequest(String estado) {
}
