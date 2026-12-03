package com.riospanama.rios_panama_api.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.AdminDtos.UsuarioAdmin;
import com.riospanama.rios_panama_api.model.Usuario;
import com.riospanama.rios_panama_api.repository.UsuarioRepository;
import com.riospanama.rios_panama_api.repository.UsuarioRepository.ReportesPorUsuario;

/**
 * Cuentas en el panel: administradores (dar o quitar el rol a una cuenta ya registrada)
 * y cuentas bloqueadas. Reglas:
 *   * Siempre queda al menos un administrador.
 *   * Un administrador no se puede bloquear (primero hay que quitarle el rol).
 *   * Una cuenta bloqueada no puede recibir el rol de administrador.
 */
@Service
public class AdminUsuarioService {

    public static final String ADMIN = "ADMIN";
    public static final String CIUDADANO = "CIUDADANO";

    private final UsuarioRepository usuarioRepository;
    private final ControlAcceso acceso;

    public AdminUsuarioService(UsuarioRepository usuarioRepository, ControlAcceso acceso) {
        this.usuarioRepository = usuarioRepository;
        this.acceso = acceso;
    }

    // Busca por nombre o correo; como máximo 100 resultados, primero administradores y bloqueados.
    @Transactional(readOnly = true)
    public List<UsuarioAdmin> buscar(String texto, boolean soloAdmins, boolean soloBloqueados, Long adminId) {
        acceso.administrador(adminId);
        String limpio = texto == null || texto.isBlank() ? null : texto.trim();
        if (limpio != null && limpio.length() > 100) limpio = limpio.substring(0, 100);
        List<Usuario> usuarios = usuarioRepository.buscar(limpio, soloAdmins, soloBloqueados);
        Map<Long, Long> reportes = usuarios.isEmpty() ? Map.of()
                : usuarioRepository.contarReportes(usuarios.stream().map(Usuario::getId).toList()).stream()
                        .collect(Collectors.toMap(ReportesPorUsuario::getUsuarioId, ReportesPorUsuario::getTotal));
        return usuarios.stream().map(u -> aRespuesta(u, reportes.getOrDefault(u.getId(), 0L))).toList();
    }

    @Transactional
    public UsuarioAdmin cambiarRol(Long usuarioId, String rol, Long adminId) {
        acceso.administrador(adminId);
        if (!ADMIN.equals(rol) && !CIUDADANO.equals(rol)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rol no válido.");
        }
        // Bloquea las filas de los administradores mientras dura el cambio.
        List<Usuario> admins = usuarioRepository.administradoresParaCambiar();
        Usuario usuario = buscar(usuarioId);
        if (rol.equals(usuario.getRol())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    ADMIN.equals(rol) ? "Esa cuenta ya es administradora." : "Esa cuenta ya es ciudadana.");
        }
        if (ADMIN.equals(rol) && usuario.isBloqueado()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Primero desbloquea la cuenta para darle el rol de administrador.");
        }
        if (CIUDADANO.equals(rol) && admins.size() <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Debe quedar al menos un administrador.");
        }
        usuario.setRol(rol);
        return aRespuesta(usuarioRepository.saveAndFlush(usuario), reportesDe(usuario));
    }

    @Transactional
    public UsuarioAdmin cambiarBloqueo(Long usuarioId, Boolean bloquear, Long adminId) {
        acceso.administrador(adminId);
        if (bloquear == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indica si se bloquea o se desbloquea la cuenta.");
        }
        Usuario usuario = buscar(usuarioId);
        if (bloquear && usuario.esAdministrador()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede bloquear a un administrador. Quítale primero el rol.");
        }
        if (bloquear == usuario.isBloqueado()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    bloquear ? "La cuenta ya está bloqueada." : "La cuenta no está bloqueada.");
        }
        usuario.setBloqueado(bloquear);
        return aRespuesta(usuarioRepository.saveAndFlush(usuario), reportesDe(usuario));
    }

    private long reportesDe(Usuario usuario) {
        return usuarioRepository.contarReportes(List.of(usuario.getId())).stream()
                .mapToLong(ReportesPorUsuario::getTotal).sum();
    }

    private Usuario buscar(Long usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Esa cuenta no existe."));
    }

    private static UsuarioAdmin aRespuesta(Usuario u, long reportes) {
        return new UsuarioAdmin(u.getId(), u.getNombre(), u.getCorreo(), u.getRol(), u.isBloqueado(),
                u.getBloqueadoEn() == null ? null : u.getBloqueadoEn().toString(),
                u.getCreadoEn() == null ? null : u.getCreadoEn().toString(),
                reportes);
    }
}
