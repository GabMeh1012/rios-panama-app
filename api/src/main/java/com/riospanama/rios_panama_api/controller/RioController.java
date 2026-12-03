package com.riospanama.rios_panama_api.controller;

import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.FocoCriticoResponse;
import com.riospanama.rios_panama_api.dto.RioRequest;
import com.riospanama.rios_panama_api.dto.RioResponse;
import com.riospanama.rios_panama_api.model.ConfiguracionAlertas;
import com.riospanama.rios_panama_api.model.Rio;
import com.riospanama.rios_panama_api.repository.RioRepository;
import com.riospanama.rios_panama_api.service.ConfiguracionService;
import com.riospanama.rios_panama_api.service.ControlAcceso;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/rios")
public class RioController {

    private final RioRepository rioRepository;
    private final ConfiguracionService configuracionService;
    private final ControlAcceso acceso;

    public RioController(RioRepository rioRepository, ConfiguracionService configuracionService, ControlAcceso acceso) {
        this.rioRepository = rioRepository;
        this.configuracionService = configuracionService;
        this.acceso = acceso;
    }

    // GET /api/rios -> lista de ríos, ordenada por nombre
    @GetMapping
    public List<RioResponse> listar() {
        return rioRepository.findAll().stream()
                .sorted(Comparator.comparing(Rio::getNombre))
                .map(RioController::aRespuesta)
                .toList();
    }

    // GET /api/rios/focos-criticos -> [{ rio, total }], del más afectado al menos afectado (público).
    // Usa la regla guardada en la base (mínimo de reportes y días), que se cambia desde el panel.
    @GetMapping("/focos-criticos")
    public List<FocoCriticoResponse> focosCriticos() {
        ConfiguracionAlertas regla = configuracionService.actual();
        return rioRepository.focosCriticos(regla.getMinReportes(), regla.getVentanaDias()).stream()
                .map(f -> new FocoCriticoResponse(f.getRio(), f.getTotal()))
                .toList();
    }

    // POST /api/rios -> crea un río (HTTP 201). Solo administradores. Si ya existe ese nombre: HTTP 409.
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RioResponse crear(@Valid @RequestBody RioRequest solicitud, @AuthenticationPrincipal Jwt jwt) {
        acceso.administrador(Long.valueOf(jwt.getSubject()));
        String nombre = solicitud.nombre().trim();
        if (rioRepository.findByNombre(nombre).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un río con ese nombre");
        }
        Rio rio = new Rio();
        rio.setNombre(nombre);
        rio.setProvincia(solicitud.provincia());
        rio.setCorregimiento(solicitud.corregimiento());
        return aRespuesta(rioRepository.save(rio));
    }

    private static RioResponse aRespuesta(Rio r) {
        return new RioResponse(
                r.getId(), r.getNombre(), r.getProvincia(), r.getCorregimiento(),
                r.getLat(), r.getLng(),
                r.getCuenca(), r.getSuperficie(), r.getLongitud(), r.getVertiente(), r.getUsoPrincipal(),
                r.getFuente());
    }
}
