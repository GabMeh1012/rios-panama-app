package com.riospanama.rios_panama_api.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.CanalResponse;
import com.riospanama.rios_panama_api.dto.MensajeResponse;
import com.riospanama.rios_panama_api.model.Comentario;
import com.riospanama.rios_panama_api.model.Rio;
import com.riospanama.rios_panama_api.model.Usuario;
import com.riospanama.rios_panama_api.repository.ComentarioRepository;
import com.riospanama.rios_panama_api.repository.ComentarioRepository.ResumenCanal;
import com.riospanama.rios_panama_api.repository.RioRepository;
import com.riospanama.rios_panama_api.repository.UsuarioRepository;

/**
 * Comunidad: un canal por río más el canal "General".
 * En la API, el canal se indica con el id del río; el canal General usa el id 0.
 */
@Service
public class ComunidadService {

    public static final long CANAL_GENERAL = 0L;
    public static final int TEXTO_MAXIMO = 1000;
    // Límite de envío: una persona puede publicar como máximo un mensaje cada 5 segundos.
    public static final int SEGUNDOS_ENTRE_MENSAJES = 5;
    // Un mensaje se oculta para todos cuando lo reportan 3 personas distintas.
    public static final int DENUNCIAS_PARA_OCULTAR = 3;

    private final ComentarioRepository comentarioRepository;
    private final RioRepository rioRepository;
    private final UsuarioRepository usuarioRepository;

    public ComunidadService(ComentarioRepository comentarioRepository,
                            RioRepository rioRepository,
                            UsuarioRepository usuarioRepository) {
        this.comentarioRepository = comentarioRepository;
        this.rioRepository = rioRepository;
        this.usuarioRepository = usuarioRepository;
    }

    /**
     * Lista de canales: General primero y luego todos los ríos (tengan o no mensajes).
     * vistos: último mensaje que la app ya mostró en cada canal (id del canal -> id del mensaje).
     * yo: id del usuario que mira (opcional), para no contar sus propios mensajes como no leídos.
     */
    @Transactional(readOnly = true)
    public List<CanalResponse> listarCanales(Map<Long, Long> vistos, Long yo) {
        Map<Long, ResumenCanal> resumen = comentarioRepository.resumenPorCanal().stream()
                .collect(Collectors.toMap(
                        r -> r.getRioId() == null ? CANAL_GENERAL : r.getRioId(),
                        Function.identity()));

        List<Long> idsUltimos = resumen.values().stream().map(ResumenCanal::getUltimoId).toList();
        Map<Long, Comentario> ultimos = idsUltimos.isEmpty() ? Map.of()
                : comentarioRepository.findByIdIn(idsUltimos).stream()
                        .collect(Collectors.toMap(Comentario::getId, Function.identity()));

        List<CanalResponse> canales = new ArrayList<>();
        canales.add(armarCanal(CANAL_GENERAL, "General", null, resumen, ultimos, vistos, yo));
        rioRepository.findAll().stream()
                .sorted(Comparator.comparing(Rio::getNombre))
                .forEach(rio -> canales.add(
                        armarCanal(rio.getId(), rio.getNombre(), rio.getProvincia(), resumen, ultimos, vistos, yo)));
        return canales;
    }

    private CanalResponse armarCanal(long canal, String nombre, String provincia,
                                     Map<Long, ResumenCanal> resumen, Map<Long, Comentario> ultimos,
                                     Map<Long, Long> vistos, Long yo) {
        ResumenCanal r = resumen.get(canal);
        if (r == null) {
            return new CanalResponse(canal == CANAL_GENERAL ? null : canal, nombre, provincia, 0, 0, null);
        }
        long vistoHasta = vistos.getOrDefault(canal, 0L);
        long noLeidos = 0;
        if (r.getUltimoId() > vistoHasta) {
            noLeidos = canal == CANAL_GENERAL
                    ? comentarioRepository.contarNoLeidosGeneral(vistoHasta, yo)
                    : comentarioRepository.contarNoLeidos(canal, vistoHasta, yo);
        }
        Comentario ultimo = ultimos.get(r.getUltimoId());
        return new CanalResponse(canal == CANAL_GENERAL ? null : canal, nombre, provincia,
                r.getTotal(), noLeidos, ultimo == null ? null : aRespuesta(ultimo));
    }

    /**
     * Mensajes de un canal, del más antiguo al más nuevo.
     * Sin parámetros: los 30 más recientes. antesDe: los 30 anteriores a ese mensaje.
     * despuesDe: solo los nuevos desde ese mensaje (hasta 100).
     */
    @Transactional(readOnly = true)
    public List<MensajeResponse> mensajes(long canal, Long antesDe, Long despuesDe) {
        validarCanal(canal);
        boolean general = canal == CANAL_GENERAL;
        List<Comentario> lista;
        if (despuesDe != null) {
            // Ya vienen del más antiguo al más nuevo.
            lista = general
                    ? comentarioRepository.findTop100ByRioIsNullAndOcultoFalseAndIdGreaterThanOrderByIdAsc(despuesDe)
                    : comentarioRepository.findTop100ByRioIdAndOcultoFalseAndIdGreaterThanOrderByIdAsc(canal, despuesDe);
            return lista.stream().map(ComunidadService::aRespuesta).toList();
        }
        if (antesDe != null) {
            lista = general
                    ? comentarioRepository.findTop30ByRioIsNullAndOcultoFalseAndIdLessThanOrderByIdDesc(antesDe)
                    : comentarioRepository.findTop30ByRioIdAndOcultoFalseAndIdLessThanOrderByIdDesc(canal, antesDe);
        } else {
            lista = general
                    ? comentarioRepository.findTop30ByRioIsNullAndOcultoFalseOrderByIdDesc()
                    : comentarioRepository.findTop30ByRioIdAndOcultoFalseOrderByIdDesc(canal);
        }
        // La base los entrega del más nuevo al más viejo; la app los muestra al revés.
        List<MensajeResponse> respuesta = new ArrayList<>(lista.stream().map(ComunidadService::aRespuesta).toList());
        java.util.Collections.reverse(respuesta);
        return respuesta;
    }

    @Transactional
    public MensajeResponse publicar(long canal, String textoRecibido, Long usuarioId) {
        Rio rio = validarCanal(canal);
        String texto = textoRecibido == null ? "" : textoRecibido.trim();
        if (texto.isEmpty()) {
            throw error(HttpStatus.BAD_REQUEST, "Escribe un mensaje antes de enviarlo.");
        }
        if (texto.length() > TEXTO_MAXIMO) {
            throw error(HttpStatus.BAD_REQUEST, "El mensaje puede tener como máximo " + TEXTO_MAXIMO + " caracteres.");
        }
        Usuario autor = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> error(HttpStatus.UNAUTHORIZED, "La sesión ya no es válida. Inicia sesión de nuevo."));
        Instant limite = Instant.now().minusSeconds(SEGUNDOS_ENTRE_MENSAJES);
        if (comentarioRepository.existsByUsuarioIdAndCreadoEnAfter(usuarioId, limite)) {
            throw error(HttpStatus.TOO_MANY_REQUESTS, "Vas muy rápido: espera unos segundos antes de enviar otro mensaje.");
        }

        Comentario comentario = new Comentario();
        comentario.setUsuario(autor);
        comentario.setRio(rio);
        comentario.setTexto(texto);
        return aRespuesta(comentarioRepository.save(comentario));
    }

    // Borra un mensaje. Solo su autor o un administrador.
    @Transactional
    public void borrar(Long mensajeId, Long usuarioId, boolean esAdmin) {
        Comentario comentario = comentarioRepository.findById(mensajeId)
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Ese mensaje ya no existe."));
        boolean esAutor = comentario.getUsuario() != null && comentario.getUsuario().getId().equals(usuarioId);
        if (!esAutor && !esAdmin) {
            throw error(HttpStatus.FORBIDDEN, "Solo puedes borrar tus propios mensajes.");
        }
        comentarioRepository.delete(comentario);
    }

    // Reporta un mensaje como inapropiado. Al llegar a 3 personas, se oculta para todos.
    @Transactional
    public void reportar(Long mensajeId, Long usuarioId) {
        Comentario comentario = comentarioRepository.findById(mensajeId)
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Ese mensaje ya no existe."));
        if (comentario.getUsuario() != null && comentario.getUsuario().getId().equals(usuarioId)) {
            throw error(HttpStatus.BAD_REQUEST, "No puedes reportar tu propio mensaje.");
        }
        comentarioRepository.denunciar(mensajeId, usuarioId);
        if (!comentario.isOculto() && comentarioRepository.contarDenuncias(mensajeId) >= DENUNCIAS_PARA_OCULTAR) {
            comentario.setOculto(true);
        }
    }

    // Devuelve el río del canal (null para General). 404 si el río no existe.
    private Rio validarCanal(long canal) {
        if (canal == CANAL_GENERAL) return null;
        return rioRepository.findById(canal)
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Ese canal no existe."));
    }

    private static MensajeResponse aRespuesta(Comentario c) {
        Usuario u = c.getUsuario();
        String nombre = u != null ? u.getNombre() : "Usuario eliminado";
        return new MensajeResponse(
                c.getId(),
                c.getTexto(),
                c.getCreadoEn().toString(),
                u != null ? u.getId() : null,
                nombre,
                iniciales(nombre),
                c.getRio() != null ? c.getRio().getId() : null);
    }

    // "Gabriela Fuentes" -> "GF"; "Vecino de ejemplo 03" -> "V3".
    static String iniciales(String nombre) {
        String[] partes = nombre.trim().split("\\s+");
        if (partes.length == 0 || partes[0].isEmpty()) return "?";
        String ultima = partes[partes.length - 1];
        if (partes.length > 1 && ultima.matches("\\d+")) {
            return (partes[0].substring(0, 1) + Integer.parseInt(ultima)).toUpperCase();
        }
        String segunda = partes.length > 1 ? partes[1].substring(0, 1) : "";
        return (partes[0].substring(0, 1) + segunda).toUpperCase();
    }

    private static ResponseStatusException error(HttpStatus estado, String mensaje) {
        return new ResponseStatusException(estado, mensaje);
    }
}
