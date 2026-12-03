package com.riospanama.rios_panama_api.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.model.Usuario;
import com.riospanama.rios_panama_api.repository.UsuarioRepository;

/**
 * Comprueba en la base de datos, en cada petición, quién es la persona del token:
 *   * que la cuenta exista,
 *   * que no esté bloqueada (para cualquier cambio),
 *   * que sea administradora (para el panel).
 * El rol que viaja dentro del token no se usa para dar permisos: así, quitar el rol o
 * bloquear una cuenta tiene efecto inmediato, sin esperar a que venza la sesión.
 */
@Service
public class ControlAcceso {

    public static final String CUENTA_SUSPENDIDA =
            "Tu cuenta está suspendida. Si crees que es un error, escribe al equipo de Ríos PTY.";
    private static final String SESION_INVALIDA = "La sesión ya no es válida. Inicia sesión de nuevo.";

    private final UsuarioRepository usuarioRepository;

    public ControlAcceso(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    /** La cuenta existe (puede estar bloqueada). Para consultas como "Mis reportes". */
    public Usuario existente(Long usuarioId) {
        if (usuarioId == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, SESION_INVALIDA);
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, SESION_INVALIDA));
    }

    /** La cuenta existe y no está bloqueada. Para cualquier acción que cambie algo. */
    public Usuario activo(Long usuarioId) {
        Usuario usuario = existente(usuarioId);
        if (usuario.isBloqueado()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, CUENTA_SUSPENDIDA);
        }
        return usuario;
    }

    /** La cuenta existe, no está bloqueada y tiene el rol ADMIN en la base de datos. */
    public Usuario administrador(Long usuarioId) {
        Usuario usuario = activo(usuarioId);
        if (!usuario.esAdministrador()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Esta acción es solo para administradores.");
        }
        return usuario;
    }

    /** true si el id corresponde a un administrador activo. Para decidir qué se muestra, sin lanzar errores. */
    public boolean esAdministrador(Long usuarioId) {
        if (usuarioId == null) return false;
        return usuarioRepository.findById(usuarioId)
                .map(u -> u.esAdministrador() && !u.isBloqueado())
                .orElse(false);
    }
}
