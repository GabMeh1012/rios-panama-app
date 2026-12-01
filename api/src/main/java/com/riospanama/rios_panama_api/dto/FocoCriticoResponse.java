package com.riospanama.rios_panama_api.dto;

/** Río con foco crítico y cuántos reportes activos tiene. */
public record FocoCriticoResponse(String rio, long total) {
}
