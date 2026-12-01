package com.riospanama.rios_panama_api.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.riospanama.rios_panama_api.model.Comentario;

/**
 * Acceso a los mensajes de la Comunidad. Cada consulta existe en dos versiones:
 * la de un río (RioId) y la del canal "General" (RioIsNull).
 * Los mensajes ocultos (reportados por 3 personas) nunca se devuelven.
 */
public interface ComentarioRepository extends JpaRepository<Comentario, Long> {

    // Los 30 más recientes de un canal (la app los muestra de abajo hacia arriba).
    @EntityGraph(attributePaths = {"usuario"})
    List<Comentario> findTop30ByRioIdAndOcultoFalseOrderByIdDesc(Long rioId);

    @EntityGraph(attributePaths = {"usuario"})
    List<Comentario> findTop30ByRioIsNullAndOcultoFalseOrderByIdDesc();

    // "Ver mensajes anteriores": los 30 anteriores a un mensaje.
    @EntityGraph(attributePaths = {"usuario"})
    List<Comentario> findTop30ByRioIdAndOcultoFalseAndIdLessThanOrderByIdDesc(Long rioId, Long antesDe);

    @EntityGraph(attributePaths = {"usuario"})
    List<Comentario> findTop30ByRioIsNullAndOcultoFalseAndIdLessThanOrderByIdDesc(Long antesDe);

    // Mensajes nuevos desde el último que tiene la app (se consulta cada 10 segundos).
    @EntityGraph(attributePaths = {"usuario"})
    List<Comentario> findTop100ByRioIdAndOcultoFalseAndIdGreaterThanOrderByIdAsc(Long rioId, Long despuesDe);

    @EntityGraph(attributePaths = {"usuario"})
    List<Comentario> findTop100ByRioIsNullAndOcultoFalseAndIdGreaterThanOrderByIdAsc(Long despuesDe);

    // Mensajes por id (para el último mensaje de cada canal), con su autor.
    @EntityGraph(attributePaths = {"usuario", "rio"})
    List<Comentario> findByIdIn(List<Long> ids);

    // Resumen de cada canal: cuántos mensajes tiene y cuál es el último.
    // rioId null = canal "General".
    interface ResumenCanal {
        Long getRioId();
        Long getTotal();
        Long getUltimoId();
    }

    @Query(value = """
            SELECT rio_id AS "rioId", count(*) AS "total", max(id) AS "ultimoId"
            FROM comentarios
            WHERE NOT oculto
            GROUP BY rio_id
            """, nativeQuery = true)
    List<ResumenCanal> resumenPorCanal();

    // Mensajes que la persona todavía no ha leído en un canal (los de otras personas).
    @Query(value = """
            SELECT count(*) FROM comentarios
            WHERE NOT oculto AND rio_id = :rioId AND id > :vistoHasta
              AND (CAST(:usuarioId AS BIGINT) IS NULL OR usuario_id IS DISTINCT FROM :usuarioId)
            """, nativeQuery = true)
    long contarNoLeidos(@Param("rioId") Long rioId, @Param("vistoHasta") Long vistoHasta, @Param("usuarioId") Long usuarioId);

    @Query(value = """
            SELECT count(*) FROM comentarios
            WHERE NOT oculto AND rio_id IS NULL AND id > :vistoHasta
              AND (CAST(:usuarioId AS BIGINT) IS NULL OR usuario_id IS DISTINCT FROM :usuarioId)
            """, nativeQuery = true)
    long contarNoLeidosGeneral(@Param("vistoHasta") Long vistoHasta, @Param("usuarioId") Long usuarioId);

    // Límite de envío: ¿la persona escribió algo después de este momento?
    boolean existsByUsuarioIdAndCreadoEnAfter(Long usuarioId, Instant desde);

    // "Reportar mensaje": una vez por persona (si ya lo reportó, no hace nada).
    @Modifying
    @Query(value = """
            INSERT INTO denuncias_comentario (comentario_id, usuario_id)
            VALUES (:comentarioId, :usuarioId)
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    int denunciar(@Param("comentarioId") Long comentarioId, @Param("usuarioId") Long usuarioId);

    @Query(value = "SELECT count(*) FROM denuncias_comentario WHERE comentario_id = :comentarioId", nativeQuery = true)
    long contarDenuncias(@Param("comentarioId") Long comentarioId);
}
