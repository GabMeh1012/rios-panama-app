package com.riospanama.rios_panama_api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Reporte tal como lo espera el frontend de React (mismos nombres de campo que
 * los reportes de localStorage), para no tener que cambiar las pantallas.
 */
public record ReporteResponse(
        Long id,
        String rio,
        String provincia,
        String corregimiento,
        BigDecimal lat,
        BigDecimal lng,
        List<String> tipos,
        String tipo,              // el primer tipo (React lo usa en filtros e íconos)
        List<String> marcas,      // null si el reporte no tiene marcas
        String severidad,
        String descripcion,
        String foto,
        LocalDate fecha,          // formato yyyy-MM-dd
        int confirmaciones,       // cantidad real de filas en la tabla confirmaciones
        String estado,
        String autor,             // nombre del usuario; null si es anónimo
        Long usuarioId,           // id del autor ("Mis reportes" filtra por este dato); null si es anónimo
        String motivoRechazo) {   // solo en "Mis reportes", si el reporte fue rechazado; si no, null
}
