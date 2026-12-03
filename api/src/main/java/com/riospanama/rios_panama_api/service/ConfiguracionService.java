package com.riospanama.rios_panama_api.service;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.AdminDtos.ConfiguracionRequest;
import com.riospanama.rios_panama_api.dto.AdminDtos.ConfiguracionResponse;
import com.riospanama.rios_panama_api.model.ConfiguracionAlertas;
import com.riospanama.rios_panama_api.repository.ConfiguracionAlertasRepository;

/**
 * Regla de la alerta de foco crítico (tabla configuracion_alertas, V15).
 * La leen la API (focos críticos), la app ciudadana y el panel; solo un administrador la cambia.
 * Si por algún motivo la fila no existe, se usan los valores de siempre (3 reportes, 30 días).
 */
@Service
public class ConfiguracionService {

    public static final int MIN_REPORTES_MINIMO = 1;
    public static final int MIN_REPORTES_MAXIMO = 50;
    public static final int VENTANA_MINIMA = 1;
    public static final int VENTANA_MAXIMA = 365;

    private final ConfiguracionAlertasRepository repositorio;
    private final ControlAcceso acceso;

    public ConfiguracionService(ConfiguracionAlertasRepository repositorio, ControlAcceso acceso) {
        this.repositorio = repositorio;
        this.acceso = acceso;
    }

    @Transactional(readOnly = true)
    public ConfiguracionAlertas actual() {
        return repositorio.findById(ConfiguracionAlertas.ID).orElseGet(ConfiguracionAlertas::new);
    }

    @Transactional(readOnly = true)
    public ConfiguracionResponse obtener() {
        return aRespuesta(actual());
    }

    @Transactional
    public ConfiguracionResponse guardar(ConfiguracionRequest req, Long adminId) {
        acceso.administrador(adminId);
        if (req == null || req.minReportes() == null || req.ventanaDias() == null) {
            throw error("Indica el mínimo de reportes y los días.");
        }
        if (req.minReportes() < MIN_REPORTES_MINIMO || req.minReportes() > MIN_REPORTES_MAXIMO) {
            throw error("El mínimo de reportes debe estar entre " + MIN_REPORTES_MINIMO + " y " + MIN_REPORTES_MAXIMO + ".");
        }
        if (req.ventanaDias() < VENTANA_MINIMA || req.ventanaDias() > VENTANA_MAXIMA) {
            throw error("Los días deben estar entre " + VENTANA_MINIMA + " y " + VENTANA_MAXIMA + ".");
        }
        ConfiguracionAlertas config = actual();
        config.setMinReportes(req.minReportes());
        config.setVentanaDias(req.ventanaDias());
        if (req.campanita() != null) config.setCampanita(req.campanita());
        config.setActualizadoEn(Instant.now());
        config.setActualizadoPor(adminId);
        return aRespuesta(repositorio.save(config));
    }

    private static ConfiguracionResponse aRespuesta(ConfiguracionAlertas c) {
        return new ConfiguracionResponse(c.getMinReportes(), c.getVentanaDias(), c.isCampanita(),
                c.getActualizadoEn() == null ? null : c.getActualizadoEn().toString());
    }

    private static ResponseStatusException error(String mensaje) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
    }
}
