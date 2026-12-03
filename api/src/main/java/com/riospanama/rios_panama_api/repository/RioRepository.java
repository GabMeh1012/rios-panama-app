package com.riospanama.rios_panama_api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.riospanama.rios_panama_api.model.Rio;

public interface RioRepository extends JpaRepository<Rio, Long> {

    Optional<Rio> findByNombre(String nombre);

    interface FocoCritico {
        String getRio();
        long getTotal();
    }

    // Ríos con foco crítico: "minimo" o más reportes abiertos (nuevo, en revisión o enviado a
    // autoridad) creados hoy o en los "dias" días anteriores (días de Panamá). La regla se
    // guarda en configuracion_alertas (V15). El JOIN deja fuera los reportes sin río.
    @Query(value = """
            SELECT r.nombre AS "rio", count(*) AS "total"
            FROM reportes p
            JOIN rios r ON r.id = p.rio_id
            WHERE p.estado IN ('nuevo', 'en revisión', 'enviado a autoridad')
              AND p.creado_en >= (date_trunc('day', now() AT TIME ZONE 'America/Panama')
                                  - make_interval(days => CAST(:dias AS INTEGER)))
                                 AT TIME ZONE 'America/Panama'
            GROUP BY r.id, r.nombre
            HAVING count(*) >= :minimo
            ORDER BY count(*) DESC, r.nombre
            """, nativeQuery = true)
    List<FocoCritico> focosCriticos(@Param("minimo") int minimo, @Param("dias") int dias);
}
