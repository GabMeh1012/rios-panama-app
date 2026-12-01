package com.riospanama.rios_panama_api.service;

import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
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
import com.riospanama.rios_panama_api.model.Marca;
import com.riospanama.rios_panama_api.model.Reporte;
import com.riospanama.rios_panama_api.model.TipoContaminacion;
import com.riospanama.rios_panama_api.model.Usuario;
import com.riospanama.rios_panama_api.repository.MarcaRepository;
import com.riospanama.rios_panama_api.repository.ReporteRepository;
import com.riospanama.rios_panama_api.repository.RioRepository;
import com.riospanama.rios_panama_api.repository.TipoContaminacionRepository;
import com.riospanama.rios_panama_api.repository.UsuarioRepository;

@Service
public class ReporteService {

    private static final ZoneId ZONA_PANAMA = ZoneId.of("America/Panama");
    private static final String SIN_RIO = "Punto sin identificar";
    private static final String POR_CONFIRMAR = "Por confirmar";
    private static final Set<String> ESTADOS = Set.of("nuevo", "enviado a autoridad", "atendido");

    private final ReporteRepository reporteRepository;
    private final RioRepository rioRepository;
    private final TipoContaminacionRepository tipoRepository;
    private final MarcaRepository marcaRepository;
    private final UsuarioRepository usuarioRepository;
    private final FotoService fotoService;

    public ReporteService(ReporteRepository reporteRepository,
                          RioRepository rioRepository,
                          TipoContaminacionRepository tipoRepository,
                          MarcaRepository marcaRepository,
                          UsuarioRepository usuarioRepository,
                          FotoService fotoService) {
        this.reporteRepository = reporteRepository;
        this.rioRepository = rioRepository;
        this.tipoRepository = tipoRepository;
        this.marcaRepository = marcaRepository;
        this.usuarioRepository = usuarioRepository;
        this.fotoService = fotoService;
    }

    @Transactional(readOnly = true)
    public List<ReporteResponse> listar() {
        return reporteRepository.findAllByOrderByCreadoEnDesc().stream()
                .map(this::aRespuesta)
                .toList();
    }

    // usuarioId: el usuario que inició sesión (sale del token). El reporte queda a su nombre.
    @Transactional
    public ReporteResponse crear(ReporteRequest req, Long usuarioId) {
        Usuario autor = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "La sesión ya no es válida. Inicia sesión de nuevo."));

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

        return aRespuesta(reporteRepository.save(reporte));
    }

    // ----- "Yo también" -----

    // Confirma un reporte a nombre de la persona (una vez; repetirlo no suma de nuevo).
    // No se puede confirmar un reporte propio.
    @Transactional
    public ConfirmacionResponse confirmar(Long reporteId, Long usuarioId) {
        Reporte reporte = buscarReporte(reporteId);
        if (reporte.getUsuario() != null && reporte.getUsuario().getId().equals(usuarioId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No puedes confirmar tu propio reporte.");
        }
        reporteRepository.confirmar(reporteId, usuarioId);
        return new ConfirmacionResponse(reporteId, reporteRepository.contarConfirmaciones(reporteId), true);
    }

    @Transactional
    public ConfirmacionResponse quitarConfirmacion(Long reporteId, Long usuarioId) {
        buscarReporte(reporteId);
        reporteRepository.quitarConfirmacion(reporteId, usuarioId);
        return new ConfirmacionResponse(reporteId, reporteRepository.contarConfirmaciones(reporteId), false);
    }

    @Transactional(readOnly = true)
    public List<Long> misConfirmaciones(Long usuarioId) {
        return reporteRepository.idsConfirmadosPor(usuarioId);
    }

    // ----- Estado del reporte (Opción A) -----
    //   * Cualquier persona con sesión: "nuevo" -> "enviado a autoridad" (Escalar a autoridad).
    //   * Solo un ADMIN: marcar "atendido" o corregir cualquier estado.
    // Cada cambio queda en historial_estados (quién, de qué estado a cuál y cuándo).
    @Transactional
    public ReporteResponse cambiarEstado(Long reporteId, String nuevoEstado, Long usuarioId, boolean esAdmin) {
        if (nuevoEstado == null || !ESTADOS.contains(nuevoEstado)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        }
        Reporte reporte = buscarReporte(reporteId);
        String anterior = reporte.getEstado();
        if (anterior.equals(nuevoEstado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El reporte ya está en ese estado.");
        }
        boolean escalarComoCiudadano = "nuevo".equals(anterior) && "enviado a autoridad".equals(nuevoEstado);
        if (!esAdmin && !escalarComoCiudadano) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Solo un administrador puede marcar un reporte como atendido o cambiar su estado.");
        }
        usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "La sesión ya no es válida. Inicia sesión de nuevo."));

        reporte.setEstado(nuevoEstado);
        reporteRepository.saveAndFlush(reporte);
        reporteRepository.registrarCambioDeEstado(reporteId, usuarioId, anterior, nuevoEstado);
        return aRespuesta(reporte);
    }

    @Transactional(readOnly = true)
    public List<CambioEstadoResponse> historial(Long reporteId) {
        buscarReporte(reporteId);
        return reporteRepository.historial(reporteId).stream()
                .map(h -> new CambioEstadoResponse(h.getEstadoAnterior(), h.getEstadoNuevo(), h.getUsuarioNombre(), h.getCreadoEn()))
                .toList();
    }

    private Reporte buscarReporte(Long reporteId) {
        return reporteRepository.findConDetalleById(reporteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ese reporte no existe."));
    }

    // Convierte la entidad al formato JSON que espera React.
    private ReporteResponse aRespuesta(Reporte r) {
        List<String> tipos = r.getTipos().stream()
                .sorted(Comparator.comparing(TipoContaminacion::getId))
                .map(TipoContaminacion::getNombre)
                .toList();

        List<String> marcas = new ArrayList<>(
                r.getMarcas().stream().map(Marca::getNombre).sorted().toList());
        if (r.getOtraMarca() != null && !r.getOtraMarca().isBlank()) {
            Arrays.stream(r.getOtraMarca().split(";"))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .forEach(marcas::add);
        }

        // React usa provincia y corregimiento como texto (nunca deben ser null).
        boolean conRio = r.getRio() != null;
        String nombreRio = conRio ? r.getRio().getNombre() : SIN_RIO;
        String provincia = conRio && r.getRio().getProvincia() != null ? r.getRio().getProvincia() : POR_CONFIRMAR;
        String corregimiento = conRio && r.getRio().getCorregimiento() != null ? r.getRio().getCorregimiento() : POR_CONFIRMAR;

        return new ReporteResponse(
                r.getId(),
                nombreRio,
                provincia,
                corregimiento,
                r.getLat(),
                r.getLng(),
                tipos,
                tipos.isEmpty() ? null : tipos.get(0),
                marcas.isEmpty() ? null : marcas,
                r.getSeveridad(),
                r.getDescripcion(),
                r.getFotoUrl(),
                r.getCreadoEn().atZone(ZONA_PANAMA).toLocalDate(),
                r.getConfirmaciones(),
                r.getEstado(),
                r.getUsuario() != null ? r.getUsuario().getNombre() : null,
                r.getUsuario() != null ? r.getUsuario().getId() : null);
    }
}
