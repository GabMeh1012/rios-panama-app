package com.riospanama.rios_panama_api.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.CambioEstadoResponse;
import com.riospanama.rios_panama_api.dto.ConfirmacionResponse;
import com.riospanama.rios_panama_api.dto.ReporteRequest;
import com.riospanama.rios_panama_api.dto.ReporteResponse;
import com.riospanama.rios_panama_api.model.EstadosReporte;
import com.riospanama.rios_panama_api.model.Marca;
import com.riospanama.rios_panama_api.model.Reporte;
import com.riospanama.rios_panama_api.model.TipoContaminacion;
import com.riospanama.rios_panama_api.model.Usuario;
import com.riospanama.rios_panama_api.repository.MarcaRepository;
import com.riospanama.rios_panama_api.repository.ReporteRepository;
import com.riospanama.rios_panama_api.repository.ReporteRepository.MotivoRechazo;
import com.riospanama.rios_panama_api.repository.RioRepository;
import com.riospanama.rios_panama_api.repository.TipoContaminacionRepository;

/**
 * Reportes de la app ciudadana: listar, crear, "Yo también", escalar a la autoridad e historial.
 * Las acciones del panel de administración están en AdminReporteService.
 *
 * Los reportes rechazados no se muestran al público: solo los ven su autor ("Mis reportes",
 * con el motivo) y los administradores.
 */
@Service
public class ReporteService {

    static final ZoneId ZONA_PANAMA = ZoneId.of("America/Panama");
    static final String SIN_RIO = "Punto sin identificar";
    static final String POR_CONFIRMAR = "Por confirmar";
    static final String NO_EXISTE = "Ese reporte no existe.";

    private final ReporteRepository reporteRepository;
    private final RioRepository rioRepository;
    private final TipoContaminacionRepository tipoRepository;
    private final MarcaRepository marcaRepository;
    private final FotoService fotoService;
    private final ControlAcceso acceso;

    public ReporteService(ReporteRepository reporteRepository,
                          RioRepository rioRepository,
                          TipoContaminacionRepository tipoRepository,
                          MarcaRepository marcaRepository,
                          FotoService fotoService,
                          ControlAcceso acceso) {
        this.reporteRepository = reporteRepository;
        this.rioRepository = rioRepository;
        this.tipoRepository = tipoRepository;
        this.marcaRepository = marcaRepository;
        this.fotoService = fotoService;
        this.acceso = acceso;
    }

    // Lista pública: todos menos los rechazados.
    @Transactional(readOnly = true)
    public List<ReporteResponse> listar() {
        return reporteRepository.findByEstadoNotOrderByCreadoEnDesc(EstadosReporte.RECHAZADO).stream()
                .map(r -> aRespuesta(r, null))
                .toList();
    }

    // "Mis reportes": los de la persona, incluidos los rechazados con su motivo.
    @Transactional(readOnly = true)
    public List<ReporteResponse> mios(Long usuarioId) {
        acceso.existente(usuarioId);
        List<Reporte> reportes = reporteRepository.findByUsuario_IdOrderByCreadoEnDesc(usuarioId);
        Map<Long, String> motivos = motivosDeRechazo(reporteRepository, reportes);
        return reportes.stream().map(r -> aRespuesta(r, motivos.get(r.getId()))).toList();
    }

    // usuarioId: el usuario que inició sesión (sale del token). El reporte queda a su nombre.
    @Transactional
    public ReporteResponse crear(ReporteRequest req, Long usuarioId) {
        Usuario autor = acceso.activo(usuarioId);

        // La foto es obligatoria: debe ser una foto subida antes con POST /api/fotos
        // (así se sabe que está achicada y guardada en el almacenamiento del proyecto).
        if (!fotoService.esFotoDeEsteProyecto(req.foto())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La foto del río es obligatoria.");
        }

        Reporte reporte = new Reporte();
        reporte.setUsuario(autor);
        reporte.setLat(req.lat());
        reporte.setLng(req.lng());
        reporte.setSeveridad(req.severidad());
        reporte.setDescripcion(req.descripcion());
        reporte.setFotoUrl(req.foto());

        // Río: si el nombre no existe en la tabla rios, el reporte queda como "Punto sin identificar".
        if (req.rio() != null && !req.rio().isBlank()) {
            rioRepository.findByNombre(req.rio().trim()).ifPresent(reporte::setRio);
        }

        // Tipos de contaminación: todos deben existir en el catálogo.
        Set<String> tiposPedidos = new HashSet<>(req.tipos());
        List<TipoContaminacion> tipos = tipoRepository.findByNombreIn(tiposPedidos);
        if (tipos.size() != tiposPedidos.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de contaminación no válido");
        }
        reporte.setTipos(new HashSet<>(tipos));

        // Marcas: las que están en el catálogo se enlazan; las demás ("otra marca") se guardan como texto.
        List<String> marcasPedidas = req.marcas() == null ? List.of()
                : req.marcas().stream()
                        .filter(m -> m != null && !m.isBlank())
                        .map(String::trim)
                        .toList();
        if (!marcasPedidas.isEmpty()) {
            List<Marca> conocidas = marcaRepository.findByNombreIn(marcasPedidas);
            Set<String> nombresConocidos = conocidas.stream().map(Marca::getNombre).collect(Collectors.toSet());
            String otras = marcasPedidas.stream()
                    .filter(m -> !nombresConocidos.contains(m))
                    .collect(Collectors.joining(";"));
            reporte.setMarcas(new HashSet<>(conocidas));
            if (!otras.isEmpty()) {
                reporte.setOtraMarca(otras.length() > 100 ? otras.substring(0, 100) : otras);
            }
        }

        return aRespuesta(reporteRepository.save(reporte), null);
    }

    // ----- "Yo también" -----
    // Confirma un reporte a nombre de la persona (una vez; repetirlo no suma de nuevo).
    // No se puede confirmar un reporte propio ni uno rechazado.
    @Transactional
    public ConfirmacionResponse confirmar(Long reporteId, Long usuarioId) {
        acceso.activo(usuarioId);
        Reporte reporte = buscarVisible(reporteId);
        if (reporte.getUsuario() != null && reporte.getUsuario().getId().equals(usuarioId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No puedes confirmar tu propio reporte.");
        }
        reporteRepository.confirmar(reporteId, usuarioId);
        return new ConfirmacionResponse(reporteId, reporteRepository.contarConfirmaciones(reporteId), true);
    }

    @Transactional
    public ConfirmacionResponse quitarConfirmacion(Long reporteId, Long usuarioId) {
        acceso.activo(usuarioId);
        buscarVisible(reporteId);
        reporteRepository.quitarConfirmacion(reporteId, usuarioId);
        return new ConfirmacionResponse(reporteId, reporteRepository.contarConfirmaciones(reporteId), false);
    }

    @Transactional(readOnly = true)
    public List<Long> misConfirmaciones(Long usuarioId) {
        return reporteRepository.idsConfirmadosPor(usuarioId);
    }

    // ----- Escalar a la autoridad (app ciudadana) -----
    // Cualquier persona con sesión puede pasar un reporte de "nuevo" a "enviado a autoridad".
    // Los demás cambios de estado se hacen desde el panel de administración.
    @Transactional
    public ReporteResponse escalar(Long reporteId, String nuevoEstado, Long usuarioId) {
        if (!EstadosReporte.ENVIADO.equals(nuevoEstado)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Desde la app solo se puede enviar un reporte a la autoridad.");
        }
        acceso.activo(usuarioId);
        Reporte reporte = buscarVisible(reporteId);
        String anterior = reporte.getEstado();
        if (EstadosReporte.ENVIADO.equals(anterior)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El reporte ya fue enviado a la autoridad.");
        }
        if (!EstadosReporte.NUEVO.equals(anterior)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    EstadosReporte.EN_REVISION.equals(anterior)
                            ? "El equipo ya está revisando este reporte."
                            : "Este reporte ya está cerrado.");
        }
        reporte.setEstado(EstadosReporte.ENVIADO);
        reporteRepository.saveAndFlush(reporte);
        reporteRepository.registrarCambioDeEstado(reporteId, usuarioId, anterior, EstadosReporte.ENVIADO, null);
        return aRespuesta(reporte, null);
    }

    // Historial de estados. El de un reporte rechazado solo lo ven su autor y los administradores.
    @Transactional(readOnly = true)
    public List<CambioEstadoResponse> historial(Long reporteId, Long usuarioId) {
        Reporte reporte = buscarReporte(reporteId);
        if (EstadosReporte.RECHAZADO.equals(reporte.getEstado())) {
            boolean esAutor = usuarioId != null && reporte.getUsuario() != null
                    && reporte.getUsuario().getId().equals(usuarioId);
            if (!esAutor && !acceso.esAdministrador(usuarioId)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, NO_EXISTE);
            }
        }
        return historialDe(reporteRepository, reporteId);
    }

    static List<CambioEstadoResponse> historialDe(ReporteRepository repositorio, Long reporteId) {
        return repositorio.historial(reporteId).stream()
                .map(h -> new CambioEstadoResponse(h.getEstadoAnterior(), h.getEstadoNuevo(),
                        h.getUsuarioNombre(), h.getMotivo(), h.getCreadoEn()))
                .toList();
    }

    private Reporte buscarReporte(Long reporteId) {
        return reporteRepository.findConDetalleById(reporteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, NO_EXISTE));
    }

    // Un reporte que el público puede ver: los rechazados se tratan como si no existieran.
    private Reporte buscarVisible(Long reporteId) {
        Reporte reporte = buscarReporte(reporteId);
        if (EstadosReporte.RECHAZADO.equals(reporte.getEstado())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, NO_EXISTE);
        }
        return reporte;
    }

    // ----- Conversión al formato que espera la app (también la usa el panel) -----

    static Map<Long, String> motivosDeRechazo(ReporteRepository repositorio, List<Reporte> reportes) {
        List<Long> rechazados = reportes.stream()
                .filter(r -> EstadosReporte.RECHAZADO.equals(r.getEstado()))
                .map(Reporte::getId)
                .toList();
        if (rechazados.isEmpty()) return Map.of();
        return repositorio.motivosDeRechazo(rechazados).stream()
                .filter(m -> m.getMotivo() != null)
                .collect(Collectors.toMap(MotivoRechazo::getReporteId, MotivoRechazo::getMotivo));
    }

    static List<String> tiposDe(Reporte r) {
        return r.getTipos().stream()
                .sorted(Comparator.comparing(TipoContaminacion::getId))
                .map(TipoContaminacion::getNombre)
                .toList();
    }

    static List<String> marcasDe(Reporte r) {
        List<String> marcas = new ArrayList<>(r.getMarcas().stream().map(Marca::getNombre).sorted().toList());
        if (r.getOtraMarca() != null && !r.getOtraMarca().isBlank()) {
            Arrays.stream(r.getOtraMarca().split(";"))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .forEach(marcas::add);
        }
        return marcas.isEmpty() ? null : marcas;
    }

    static String nombreRio(Reporte r) {
        return r.getRio() != null ? r.getRio().getNombre() : SIN_RIO;
    }

    // React usa provincia y corregimiento como texto (nunca deben ser null).
    static String provinciaDe(Reporte r) {
        return r.getRio() != null && r.getRio().getProvincia() != null ? r.getRio().getProvincia() : POR_CONFIRMAR;
    }

    static String corregimientoDe(Reporte r) {
        return r.getRio() != null && r.getRio().getCorregimiento() != null ? r.getRio().getCorregimiento() : POR_CONFIRMAR;
    }

    static LocalDate fechaDe(Reporte r) {
        return r.getCreadoEn().atZone(ZONA_PANAMA).toLocalDate();
    }

    private static ReporteResponse aRespuesta(Reporte r, String motivoRechazo) {
        List<String> tipos = tiposDe(r);
        return new ReporteResponse(
                r.getId(),
                nombreRio(r),
                provinciaDe(r),
                corregimientoDe(r),
                r.getLat(),
                r.getLng(),
                tipos,
                tipos.isEmpty() ? null : tipos.get(0),
                marcasDe(r),
                r.getSeveridad(),
                r.getDescripcion(),
                r.getFotoUrl(),
                fechaDe(r),
                r.getConfirmaciones(),
                r.getEstado(),
                r.getUsuario() != null ? r.getUsuario().getNombre() : null,
                r.getUsuario() != null ? r.getUsuario().getId() : null,
                motivoRechazo);
    }
}
