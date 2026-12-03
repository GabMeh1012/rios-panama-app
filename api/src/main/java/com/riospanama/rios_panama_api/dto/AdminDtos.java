package com.riospanama.rios_panama_api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Datos que usa el panel de administración (rutas /api/admin/...).
 * Están juntos en un solo archivo porque son pequeños y solo los usa el panel.
 */
public final class AdminDtos {

    private AdminDtos() {
    }

    /** Un reporte con todo lo que necesita el panel, incluidos los rechazados. */
    public record ReporteAdmin(
            Long id,
            Long rioId,               // null = "Punto sin identificar"
            String rio,
            String provincia,
            String corregimiento,
            BigDecimal lat,
            BigDecimal lng,
            List<String> tipos,
            String tipo,
            List<String> marcas,
            String severidad,
            String descripcion,
            String foto,
            LocalDate fecha,          // día de Panamá, yyyy-MM-dd
            String creadoEn,          // ISO-8601 en UTC, para "hace 3 h"
            int confirmaciones,
            String estado,
            String autor,
            Long usuarioId,
            boolean autorBloqueado,
            String motivoRechazo) {   // motivo del último rechazo, si está rechazado
    }

    /** Cambiar el estado de un reporte. El motivo es obligatorio al rechazar. */
    public record EstadoRequest(String estado, String motivo) {
    }

    /** Cambiar el estado de varios reportes a la vez. */
    public record EstadoGrupoRequest(List<Long> ids, String estado, String motivo) {
    }

    /** Resultado de un cambio en grupo: qué reportes cambiaron y cuántos se omitieron. */
    public record EstadoGrupoResponse(List<Long> cambiados, int omitidos) {
    }

    /** Asignar o corregir el río de un reporte. rioId null = dejarlo como "Punto sin identificar". */
    public record RioRequest(Long rioId) {
    }

    /** Regla del foco crítico. */
    public record ConfiguracionRequest(Integer minReportes, Integer ventanaDias, Boolean campanita) {
    }

    public record ConfiguracionResponse(int minReportes, int ventanaDias, boolean campanita, String actualizadoEn) {
    }

    /** Una cuenta en la sección de usuarios del panel. */
    public record UsuarioAdmin(
            Long id,
            String nombre,
            String correo,
            String rol,
            boolean bloqueado,
            String bloqueadoEn,
            String creadoEn,
            long reportes) {
    }

    public record RolRequest(String rol) {
    }

    public record BloqueoRequest(Boolean bloqueado) {
    }

    /** Un dato con su cantidad (por ejemplo "Aguas negras": 12). */
    public record Conteo(String nombre, long total) {
    }

    /** Estadísticas de los reportes (sin los rechazados), de un río o de todos. */
    public record Estadisticas(
            long total,
            Map<String, Long> porEstado,
            Map<String, Long> porSeveridad,
            List<Conteo> porTipo,
            List<Conteo> porMes,      // los últimos 12 meses, del más antiguo al más reciente ("2026-11")
            List<Conteo> marcas,      // las 10 más vistas
            long confirmaciones) {
    }
}
