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
    // Todos los reportes, incluidos los rechazados: solo para el panel de administración.
    @EntityGraph(attributePaths = {"rio", "usuario", "tipos", "marcas"})
    List<Reporte> findAllByOrderByCreadoEnDesc();

    // Lista pública: todos menos los de un estado (se usa para ocultar los rechazados).
    @EntityGraph(attributePaths = {"rio", "usuario", "tipos", "marcas"})
    List<Reporte> findByEstadoNotOrderByCreadoEnDesc(String estado);

    // "Mis reportes": los de una persona, incluidos sus rechazados.
    @EntityGraph(attributePaths = {"rio", "usuario", "tipos", "marcas"})
    List<Reporte> findByUsuario_IdOrderByCreadoEnDesc(Long usuarioId);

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

    // ----- Historial de estados (tabla historial_estados, V9; motivo desde V14) -----

    @Modifying
    @Query(value = """
            INSERT INTO historial_estados (reporte_id, usuario_id, estado_anterior, estado_nuevo, motivo)
            VALUES (:reporteId, :usuarioId, :anterior, :nuevo, :motivo)
            """, nativeQuery = true)
    int registrarCambioDeEstado(@Param("reporteId") Long reporteId, @Param("usuarioId") Long usuarioId,
                                @Param("anterior") String anterior, @Param("nuevo") String nuevo,
                                @Param("motivo") String motivo);

    interface CambioDeEstado {
        String getEstadoAnterior();
        String getEstadoNuevo();
        String getUsuarioNombre();
        String getMotivo();
        String getCreadoEn(); // ISO-8601 en UTC, p. ej. "2026-12-03T15:20:00Z"
    }

    @Query(value = """
            SELECT h.estado_anterior AS "estadoAnterior", h.estado_nuevo AS "estadoNuevo",
                   u.nombre AS "usuarioNombre", h.motivo AS "motivo",
                   to_char(h.creado_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "creadoEn"
            FROM historial_estados h
            LEFT JOIN usuarios u ON u.id = h.usuario_id
            WHERE h.reporte_id = :reporteId
            ORDER BY h.creado_en DESC, h.id DESC
            """, nativeQuery = true)
    List<CambioDeEstado> historial(@Param("reporteId") Long reporteId);

    // Motivo del último rechazo de cada reporte de la lista.
    interface MotivoRechazo {
        Long getReporteId();
        String getMotivo();
    }

    @Query(value = """
            SELECT DISTINCT ON (reporte_id) reporte_id AS "reporteId", motivo AS "motivo"
            FROM historial_estados
            WHERE estado_nuevo = 'rechazado' AND reporte_id IN (:ids)
            ORDER BY reporte_id, creado_en DESC, id DESC
            """, nativeQuery = true)
    List<MotivoRechazo> motivosDeRechazo(@Param("ids") List<Long> ids);

    // ----- Estadísticas del panel (sin los rechazados). rioId null = todos los ríos. -----

    interface Conteo {
        String getNombre();
        long getTotal();
    }

    @Query(value = """
            SELECT p.estado AS "nombre", count(*) AS "total" FROM reportes p
            WHERE p.estado <> 'rechazado' AND (CAST(:rioId AS BIGINT) IS NULL OR p.rio_id = :rioId)
            GROUP BY p.estado
            """, nativeQuery = true)
    List<Conteo> contarPorEstado(@Param("rioId") Long rioId);

    @Query(value = """
            SELECT p.severidad AS "nombre", count(*) AS "total" FROM reportes p
            WHERE p.estado <> 'rechazado' AND (CAST(:rioId AS BIGINT) IS NULL OR p.rio_id = :rioId)
            GROUP BY p.severidad
            """, nativeQuery = true)
    List<Conteo> contarPorSeveridad(@Param("rioId") Long rioId);

    @Query(value = """
            SELECT t.nombre AS "nombre", count(*) AS "total"
            FROM reporte_tipos rt
            JOIN tipos_contaminacion t ON t.id = rt.tipo_id
            JOIN reportes p ON p.id = rt.reporte_id
            WHERE p.estado <> 'rechazado' AND (CAST(:rioId AS BIGINT) IS NULL OR p.rio_id = :rioId)
            GROUP BY t.nombre
            ORDER BY count(*) DESC, t.nombre
            """, nativeQuery = true)
    List<Conteo> contarPorTipo(@Param("rioId") Long rioId);

    // Reportes por mes (hora de Panamá) del mes actual y los 11 anteriores; los meses sin
    // reportes no aparecen (el servicio los completa con 0).
    @Query(value = """
            SELECT to_char(date_trunc('month', p.creado_en AT TIME ZONE 'America/Panama'), 'YYYY-MM') AS "nombre",
                   count(*) AS "total"
            FROM reportes p
            WHERE p.estado <> 'rechazado' AND (CAST(:rioId AS BIGINT) IS NULL OR p.rio_id = :rioId)
              AND p.creado_en >= (date_trunc('month', now() AT TIME ZONE 'America/Panama') - interval '11 months')
                                 AT TIME ZONE 'America/Panama'
            GROUP BY 1
            ORDER BY 1
            """, nativeQuery = true)
    List<Conteo> contarPorMes(@Param("rioId") Long rioId);

    // Las 10 marcas más vistas: las del catálogo y las escritas a mano ("otra marca", separadas por ";").
    @Query(value = """
            SELECT nombre AS "nombre", count(*) AS "total" FROM (
                SELECT m.nombre
                FROM reporte_marcas rm
                JOIN marcas m ON m.id = rm.marca_id
                JOIN reportes p ON p.id = rm.reporte_id
                WHERE p.estado <> 'rechazado' AND (CAST(:rioId AS BIGINT) IS NULL OR p.rio_id = :rioId)
                UNION ALL
                SELECT btrim(x) AS nombre
                FROM reportes p, unnest(string_to_array(p.otra_marca, ';')) AS x
                WHERE p.otra_marca IS NOT NULL AND btrim(x) <> ''
                  AND p.estado <> 'rechazado' AND (CAST(:rioId AS BIGINT) IS NULL OR p.rio_id = :rioId)
            ) t
            GROUP BY nombre
            ORDER BY count(*) DESC, nombre
            LIMIT 10
            """, nativeQuery = true)
    List<Conteo> contarMarcas(@Param("rioId") Long rioId);

    @Query(value = """
            SELECT count(*) FROM confirmaciones c JOIN reportes p ON p.id = c.reporte_id
            WHERE p.estado <> 'rechazado' AND (CAST(:rioId AS BIGINT) IS NULL OR p.rio_id = :rioId)
            """, nativeQuery = true)
    long contarConfirmacionesDe(@Param("rioId") Long rioId);
}
