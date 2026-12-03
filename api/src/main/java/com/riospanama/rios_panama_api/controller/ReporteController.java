package com.riospanama.rios_panama_api.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.riospanama.rios_panama_api.dto.CambioEstadoResponse;
import com.riospanama.rios_panama_api.dto.ConfirmacionResponse;
import com.riospanama.rios_panama_api.dto.EstadoRequest;
import com.riospanama.rios_panama_api.dto.ReporteRequest;
import com.riospanama.rios_panama_api.dto.ReporteResponse;
import com.riospanama.rios_panama_api.service.ReporteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private final ReporteService reporteService;

    public ReporteController(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    // GET /api/reportes -> todos los reportes, del más reciente al más antiguo, menos los rechazados
    @GetMapping
    public List<ReporteResponse> listar() {
        return reporteService.listar();
    }

    // POST /api/reportes -> crea un reporte y devuelve el reporte creado (HTTP 201).
    // Requiere iniciar sesión: el reporte queda ligado al usuario dueño del token.
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReporteResponse crear(@Valid @RequestBody ReporteRequest solicitud, @AuthenticationPrincipal Jwt jwt) {
        return reporteService.crear(solicitud, Long.valueOf(jwt.getSubject()));
    }

    // ----- "Yo también" (requiere sesión) -----

    // POST /api/reportes/12/confirmacion -> confirma (una vez por persona). 400 si es tu propio reporte.
    @PostMapping("/{id}/confirmacion")
    public ConfirmacionResponse confirmar(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return reporteService.confirmar(id, Long.valueOf(jwt.getSubject()));
    }

    // DELETE /api/reportes/12/confirmacion -> retira la confirmación.
    @DeleteMapping("/{id}/confirmacion")
    public ConfirmacionResponse quitarConfirmacion(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return reporteService.quitarConfirmacion(id, Long.valueOf(jwt.getSubject()));
    }

    // GET /api/reportes/mis-confirmaciones -> ids de los reportes que la persona confirmó.
    @GetMapping("/mis-confirmaciones")
    public List<Long> misConfirmaciones(@AuthenticationPrincipal Jwt jwt) {
        return reporteService.misConfirmaciones(Long.valueOf(jwt.getSubject()));
    }

    // ----- Estado (requiere sesión) -----

    // PATCH /api/reportes/12/estado  { "estado": "enviado a autoridad" }
    // "Escalar a la autoridad": solo "nuevo" -> "enviado a autoridad". Los demás cambios de
    // estado se hacen en el panel (/api/admin/reportes/{id}/estado).
    @PatchMapping("/{id}/estado")
    public ReporteResponse cambiarEstado(@PathVariable Long id, @RequestBody EstadoRequest solicitud,
                                         @AuthenticationPrincipal Jwt jwt) {
        return reporteService.escalar(id, solicitud == null ? null : solicitud.estado(), Long.valueOf(jwt.getSubject()));
    }

    // GET /api/reportes/12/historial -> cambios de estado, del más reciente al más antiguo (público).
    // El de un reporte rechazado solo lo ven su autor y los administradores (con sesión).
    @GetMapping("/{id}/historial")
    public List<CambioEstadoResponse> historial(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return reporteService.historial(id, jwt == null ? null : Long.valueOf(jwt.getSubject()));
    }

    // GET /api/reportes/mios -> los reportes de la persona, incluidos los rechazados con su motivo.
    @GetMapping("/mios")
    public List<ReporteResponse> mios(@AuthenticationPrincipal Jwt jwt) {
        return reporteService.mios(Long.valueOf(jwt.getSubject()));
    }
}
