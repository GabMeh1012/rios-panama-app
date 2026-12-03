package com.riospanama.rios_panama_api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.riospanama.rios_panama_api.model.Usuario;

import jakarta.persistence.LockModeType;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByCorreoIgnoreCase(String correo);

    // Administradores, bloqueando sus filas hasta terminar la transacción: así dos cambios
    // de rol al mismo tiempo no pueden dejar el sistema sin ningún administrador.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Usuario u where u.rol = 'ADMIN' order by u.id")
    List<Usuario> administradoresParaCambiar();

    // Lista del panel: busca por nombre o correo (sin distinguir mayúsculas), con filtros opcionales.
    @Query(value = """
            SELECT * FROM usuarios u
            WHERE (CAST(:texto AS TEXT) IS NULL
                   OR lower(u.nombre) LIKE '%' || lower(CAST(:texto AS TEXT)) || '%'
                   OR lower(u.correo) LIKE '%' || lower(CAST(:texto AS TEXT)) || '%')
              AND (NOT :soloAdmins OR u.rol = 'ADMIN')
              AND (NOT :soloBloqueados OR u.bloqueado)
            ORDER BY (u.rol = 'ADMIN') DESC, u.bloqueado DESC, u.nombre, u.id
            LIMIT 100
            """, nativeQuery = true)
    List<Usuario> buscar(@Param("texto") String texto,
                         @Param("soloAdmins") boolean soloAdmins,
                         @Param("soloBloqueados") boolean soloBloqueados);

    // Cuántos reportes creó cada usuario de la lista.
    interface ReportesPorUsuario {
        Long getUsuarioId();
        long getTotal();
    }

    @Query(value = """
            SELECT usuario_id AS "usuarioId", count(*) AS "total"
            FROM reportes WHERE usuario_id IN (:ids) GROUP BY usuario_id
            """, nativeQuery = true)
    List<ReportesPorUsuario> contarReportes(@Param("ids") List<Long> ids);
}
