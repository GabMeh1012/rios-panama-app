package com.riospanama.rios_panama_api.dto;

/** Resultado de confirmar o retirar "Yo también": total de confirmaciones y si la persona confirmó. */
public record ConfirmacionResponse(Long reporteId, long confirmaciones, boolean confirmado) {
}
