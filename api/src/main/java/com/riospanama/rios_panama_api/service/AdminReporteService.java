package com.riospanama.rios_panama_api.service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.AdminDtos.Conteo;
import com.riospanama.rios_panama_api.dto.AdminDtos.EstadoGrupoResponse;
import com.riospanama.rios_panama_api.dto.AdminDtos.Estadisticas;
import com.riospanama.rios_panama_api.dto.AdminDtos.ReporteAdmin;
import com.riospanama.rios_panama_api.dto.CambioEstadoResponse;
import com.riospanama.rios_panama_api.model.EstadosReporte;
import com.riospanama.rios_panama_api.model.Reporte;
import com.riospanama.rios_panama_api.model.Rio;
import com.riospanama.rios_panama_api.repository.ReporteRepository;
import com.riospanama.rios_panama_api.repository.RioRepository;

/**
 * Reportes en el panel de administración. Cada método comprueba primero, en la base de datos,
 * que quien lo pide sea un administrador activo.
 */
@Service
public class AdminReporteService {

    public static final int MOTIVO_MAXIMO = 200;
    public static final int GRUPO_MAXIMO = 200;

    private final ReporteRepository reporteRepository;
    private final RioRepository rioRepository;
    private final ControlAcceso acceso;

    public AdminReporteService(ReporteRepository reporteRepository, RioRepository rioRepository, ControlAcceso acceso) {
        this.reporteRepository = reporteRepository;
        this.rioRepository = rioRepository;
        this.acceso = acceso;
    }

    // Todos los reportes, incluidos los rechazados, del más reciente al más antiguo.
    @Transactional(readOnly = true)
    public List<ReporteAdmin> listar(Long adminId) {
        acceso.administrador(adminId);
        return aRespuestas(reporteRepository.findAllByOrderByCreadoEnDesc());
    }

    @Transactional(readOnly = true)
    public ReporteAdmin obtener(Long reporteId, Long adminId) {
        acceso.administrador(adminId);
        return aRespuestas(List.of(buscar(reporteId))).get(0);
    }

    @Transactional(readOnly = true)
    public List<CambioEstadoResponse> historial(Long reporteId, Long adminId) {
        acceso.administrador(adminId);
        buscar(reporteId);
        return ReporteService.historialDe(reporteRepository, reporteId);
    }

    // ----- Estados -----

    // Cambia el estado de un reporte. Abierto -> cualquier otro; cerrado -> solo reabrir ("nuevo").
    // Rechazar exige un motivo (queda en el historial y lo ve el autor).
    @Transactional
    public ReporteAdmin cambiarEstado(Long reporteId, String nuevoEstado, String motivoRecibido, Long adminId) {
        acceso.administrador(adminId);
        String motivo = validarCambio(nuevoEstado, motivoRecibido);
        Reporte reporte = buscar(reporteId);
        String anterior = reporte.getEstado();
        if (anterior.equals(nuevoEstado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El reporte ya está en ese estado.");
        }
        if (!EstadosReporte.adminPuedeCambiar(anterior, nuevoEstado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Un reporte " + anterior + " solo se puede reabrir.");
        }
        aplicar(reporte, nuevoEstado, motivo, adminId);
        return aRespuestas(List.of(reporte)).get(0);
    }

    // Cambia varios a la vez. Solo cambia los que admiten ese cambio (por ejemplo, un rechazado
    // no pasa a atendido) e informa cuántos se omitieron.
    @Transactional
    public EstadoGrupoResponse cambiarEstados(List<Long> ids, String nuevoEstado, String motivoRecibido, Long adminId) {
        acceso.administrador(adminId);
        String motivo = validarCambio(nuevoEstado, motivoRecibido);
        if (ids == null || ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Elige al menos un reporte.");
        }
        List<Long> unicos = new ArrayList<>(new LinkedHashSet<>(ids));
        if (unicos.size() > GRUPO_MAXIMO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Puedes cambiar como máximo " + GRUPO_MAXIMO + " reportes a la vez.");
        }
        List<Long> cambiados = new ArrayList<>();
        for (Reporte reporte : reporteRepository.findAllById(unicos)) {
            if (EstadosReporte.adminPuedeCambiar(reporte.getEstado(), nuevoEstado)) {
                aplicar(reporte, nuevoEstado, motivo, adminId);
                cambiados.add(reporte.getId());
            }
        }
        return new EstadoGrupoResponse(cambiados, unicos.size() - cambiados.size());
    }

    private void aplicar(Reporte reporte, String nuevoEstado, String motivo, Long adminId) {
        String anterior = reporte.getEstado();
        reporte.setEstado(nuevoEstado);
        reporteRepository.saveAndFlush(reporte);
        reporteRepository.registrarCambioDeEstado(reporte.getId(), adminId, anterior, nuevoEstado, motivo);
    }

    // Devuelve el motivo limpio (o null). Rechazar sin motivo no se permite.
    private static String validarCambio(String nuevoEstado, String motivoRecibido) {
        if (!EstadosReporte.esValido(nuevoEstado)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        }
        String motivo = motivoRecibido == null ? null : motivoRecibido.trim();
        if (motivo != null && motivo.isEmpty()) motivo = null;
        if (EstadosReporte.RECHAZADO.equals(nuevoEstado) && motivo == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indica el motivo del rechazo.");
        }
        if (motivo != null && motivo.length() > MOTIVO_MAXIMO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El motivo puede tener como máximo " + MOTIVO_MAXIMO + " caracteres.");
        }
        return motivo;
    }

    // ----- Río -----

    // Asigna o corrige el río de un reporte. rioId null lo deja como "Punto sin identificar".
    @Transactional
    public ReporteAdmin asignarRio(Long reporteId, Long rioId, Long adminId) {
        acceso.administrador(adminId);
        Reporte reporte = buscar(reporteId);
        Rio rio = rioId == null ? null : rioRepository.findById(rioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ese río no existe."));
        reporte.setRio(rio);
        reporteRepository.saveAndFlush(reporte);
        return aRespuestas(List.of(reporte)).get(0);
    }

    // ----- Estadísticas (sin los rechazados) -----

    @Transactional(readOnly = true)
    public Estadisticas estadisticas(Long rioId, Long adminId) {
        acceso.administrador(adminId);
        Map<String, Long> porEstado = new LinkedHashMap<>();
        for (String estado : EstadosReporte.TODOS) {
            if (!EstadosReporte.RECHAZADO.equals(estado)) porEstado.put(estado, 0L);
        }
        reporteRepository.contarPorEstado(rioId).forEach(c -> porEstado.put(c.getNombre(), c.getTotal()));

        Map<String, Long> porSeveridad = new LinkedHashMap<>();
        for (String s : List.of("critico", "moderado", "leve")) porSeveridad.put(s, 0L);
        reporteRepository.contarPorSeveridad(rioId).forEach(c -> porSeveridad.put(c.getNombre(), c.getTotal()));

        // Los 12 meses, incluidos los que no tienen reportes.
        Map<String, Long> meses = new LinkedHashMap<>();
        YearMonth actual = YearMonth.now(ReporteService.ZONA_PANAMA);
        for (int i = 11; i >= 0; i--) meses.put(actual.minusMonths(i).toString(), 0L);
        reporteRepository.contarPorMes(rioId).forEach(c -> meses.computeIfPresent(c.getNombre(), (k, v) -> c.getTotal()));

        long total = porEstado.values().stream().mapToLong(Long::longValue).sum();
        return new Estadisticas(
                total,
                porEstado,
                porSeveridad,
                conteos(reporteRepository.contarPorTipo(rioId)),
                meses.entrySet().stream().map(e -> new Conteo(e.getKey(), e.getValue())).toList(),
                conteos(reporteRepository.contarMarcas(rioId)),
                reporteRepository.contarConfirmacionesDe(rioId));
    }

    private static List<Conteo> conteos(List<ReporteRepository.Conteo> filas) {
        return filas.stream().map(c -> new Conteo(c.getNombre(), c.getTotal())).toList();
    }

    // ----- Exportar a CSV -----

    // Reportes filtrados (todos los filtros son opcionales), en un CSV que Excel abre con tildes.
    // Sin correos ni datos privados: solo lo que ya ve el panel.
    @Transactional(readOnly = true)
    public String csv(String estado, Long rioId, LocalDate desde, LocalDate hasta, Long adminId) {
        acceso.administrador(adminId);
        if (estado != null && !estado.isBlank() && !EstadosReporte.esValido(estado)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        }
        Predicate<ReporteAdmin> filtro = r -> (estado == null || estado.isBlank() || estado.equals(r.estado()))
                && (rioId == null || rioId.equals(r.rioId()))
                && (desde == null || !r.fecha().isBefore(desde))
                && (hasta == null || !r.fecha().isAfter(hasta));
        List<ReporteAdmin> filas = aRespuestas(reporteRepository.findAllByOrderByCreadoEnDesc()).stream()
                .filter(filtro).toList();

        StringBuilder sb = new StringBuilder("﻿"); // marca para que Excel lea UTF-8 (tildes)
        sb.append("id,fecha,rio,zona,corregimiento,latitud,longitud,tipos,severidad,estado,")
                .append("confirmaciones,descripcion,marcas,foto,autor,motivo_rechazo\r\n");
        for (ReporteAdmin r : filas) {
            sb.append(r.id()).append(',')
                    .append(r.fecha().format(DateTimeFormatter.ISO_LOCAL_DATE)).append(',')
                    .append(texto(r.rio())).append(',')
                    .append(texto(r.provincia())).append(',')
                    .append(texto(r.corregimiento())).append(',')
                    .append(r.lat().toPlainString()).append(',')
                    .append(r.lng().toPlainString()).append(',')
                    .append(texto(String.join("; ", r.tipos()))).append(',')
                    .append(texto(r.severidad())).append(',')
                    .append(texto(r.estado())).append(',')
                    .append(r.confirmaciones()).append(',')
                    .append(texto(r.descripcion())).append(',')
                    .append(texto(r.marcas() == null ? "" : String.join("; ", r.marcas()))).append(',')
                    .append(texto(r.foto())).append(',')
                    .append(texto(r.autor())).append(',')
                    .append(texto(r.motivoRechazo()))
                    .append("\r\n");
        }
        return sb.toString();
    }

    // Una celda de texto: entre comillas, y protegida para que Excel no la ejecute como
    // fórmula si empieza con = + - @ (por ejemplo, una descripción escrita a propósito).
    static String texto(String valor) {
        if (valor == null) return "";
        String v = valor.replace("\r\n", " ").replace('\n', ' ').replace('\r', ' ');
        if (!v.isEmpty() && "=+-@\t".indexOf(v.charAt(0)) >= 0) v = "'" + v;
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }

    // ----- Conversión -----

    private Reporte buscar(Long reporteId) {
        return reporteRepository.findConDetalleById(reporteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, ReporteService.NO_EXISTE));
    }

    private List<ReporteAdmin> aRespuestas(List<Reporte> reportes) {
        Map<Long, String> motivos = ReporteService.motivosDeRechazo(reporteRepository, reportes);
        return reportes.stream().map(r -> {
            List<String> tipos = ReporteService.tiposDe(r);
            return new ReporteAdmin(
                    r.getId(),
                    r.getRio() != null ? r.getRio().getId() : null,
                    ReporteService.nombreRio(r),
                    ReporteService.provinciaDe(r),
                    ReporteService.corregimientoDe(r),
                    r.getLat(),
                    r.getLng(),
                    tipos,
                    tipos.isEmpty() ? null : tipos.get(0),
                    ReporteService.marcasDe(r),
                    r.getSeveridad(),
                    r.getDescripcion(),
                    r.getFotoUrl(),
                    ReporteService.fechaDe(r),
                    r.getCreadoEn().toString(),
                    r.getConfirmaciones(),
                    r.getEstado(),
                    r.getUsuario() != null ? r.getUsuario().getNombre() : null,
                    r.getUsuario() != null ? r.getUsuario().getId() : null,
                    r.getUsuario() != null && r.getUsuario().isBloqueado(),
                    motivos.get(r.getId()));
        }).toList();
    }
}
