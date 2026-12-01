package com.riospanama.rios_panama_api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.riospanama.rios_panama_api.model.Rio;

public interface RioRepository extends JpaRepository<Rio, Long> {

    Optional<Rio> findByNombre(String nombre);

    interface FocoCritico {
        String getRio();
        long getTotal();
    }

    // Ríos con foco crítico: 3 o más reportes sin atender de los últimos 30 días
    // (días de Panamá). El JOIN deja fuera los reportes sin río identificado.
    @Query(value = """
            SELECT r.nombre AS "rio", count(*) AS "total"
            FROM reportes p
            JOIN rios r ON r.id = p.rio_id
            WHERE p.estado <> 'atendido'
              AND p.creado_en >= (date_trunc('day', now() AT TIME ZONE 'America/Panama') - interval '30 days')
                                 AT TIME ZONE 'America/Panama'
            GROUP BY r.id, r.nombre
            HAVING count(*) >= 3
            ORDER BY count(*) DESC, r.nombre
            """, nativeQuery = true)
    List<FocoCritico> focosCriticos();
}
