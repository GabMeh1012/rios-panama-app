package com.riospanama.rios_panama_api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.riospanama.rios_panama_api.model.Reporte;

public interface ReporteRepository extends JpaRepository<Reporte, Long> {

    // Trae el río, el autor, los tipos y las marcas en una sola consulta (evita consultas extra por reporte).
    @EntityGraph(attributePaths = {"rio", "usuario", "tipos", "marcas"})
    List<Reporte> findAllByOrderByCreadoEnDesc();

    // Un reporte con todo lo necesario para responder a la app.
    @EntityGraph(attributePaths = {"rio", "usuario", "tipos", "marcas"})
    Optional<Reporte> findConDetalleById(Long id);

    // ----- "Yo también" (tabla confirmaciones: una por persona y reporte) -----

    @Modifying
    @Query(value = """
            INSERT INTO confirmaciones (usuario_id, reporte_id) VALUES (:usuarioId, :reporteId)
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    int confirmar(@Param("reporteId") Long reporteId, @Param("usuarioId") Long usuarioId);

    @Modifying
    @Query(value = "DELETE FROM confirmaciones WHERE reporte_id = :reporteId AND usuario_id = :usuarioId", nativeQuery = true)
    int quitarConfirmacion(@Param("reporteId") Long reporteId, @Param("usuarioId") Long usuarioId);

    @Query(value = "SELECT count(*) FROM confirmaciones WHERE reporte_id = :reporteId", nativeQuery = true)
    long contarConfirmaciones(@Param("reporteId") Long reporteId);

    // Ids de los reportes que una persona confirmó.
    @Query(value = "SELECT reporte_id FROM confirmaciones WHERE usuario_id = :usuarioId", nativeQuery = true)
    List<Long> idsConfirmadosPor(@Param("usuarioId") Long usuarioId);

    // ----- Historial de estados (tabla historial_estados, V9) -----

    @Modifying
    @Query(value = """
            INSERT INTO historial_estados (reporte_id, usuario_id, estado_anterior, estado_nuevo)
            VALUES (:reporteId, :usuarioId, :anterior, :nuevo)
            """, nativeQuery = true)
    int registrarCambioDeEstado(@Param("reporteId") Long reporteId, @Param("usuarioId") Long usuarioId,
                                @Param("anterior") String anterior, @Param("nuevo") String nuevo);

    interface CambioDeEstado {
        String getEstadoAnterior();
        String getEstadoNuevo();
        String getUsuarioNombre();
        String getCreadoEn(); // ISO-8601 en UTC, p. ej. "2026-12-03T15:20:00Z"
    }

    @Query(value = """
            SELECT h.estado_anterior AS "estadoAnterior", h.estado_nuevo AS "estadoNuevo",
                   u.nombre AS "usuarioNombre",
                   to_char(h.creado_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "creadoEn"
            FROM historial_estados h
            LEFT JOIN usuarios u ON u.id = h.usuario_id
            WHERE h.reporte_id = :reporteId
            ORDER BY h.creado_en DESC, h.id DESC
            """, nativeQuery = true)
    List<CambioDeEstado> historial(@Param("reporteId") Long reporteId);
}
