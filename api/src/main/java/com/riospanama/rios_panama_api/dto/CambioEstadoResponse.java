package com.riospanama.rios_panama_api.dto;

/**
 * Un cambio de estado del historial de un reporte.
 * usuarioNombre es null si quien lo cambió ya no existe. motivo es null si no se indicó
 * (siempre lo hay al rechazar). creadoEn en formato ISO-8601.
 */
public record CambioEstadoResponse(String estadoAnterior, String estadoNuevo, String usuarioNombre,
                                   String motivo, String creadoEn) {
}
