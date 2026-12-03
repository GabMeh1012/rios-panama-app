package com.riospanama.rios_panama_api.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.riospanama.rios_panama_api.dto.AdminDtos.ConfiguracionResponse;
import com.riospanama.rios_panama_api.service.ConfiguracionService;

/** Configuración pública: la regla del foco crítico, para que la app ciudadana cuente igual que la API. */
@RestController
@RequestMapping("/api/configuracion")
public class ConfiguracionController {

    private final ConfiguracionService configuracionService;

    public ConfiguracionController(ConfiguracionService configuracionService) {
        this.configuracionService = configuracionService;
    }

    // GET /api/configuracion/alertas -> { minReportes, ventanaDias, campanita, actualizadoEn }
    @GetMapping("/alertas")
    public ConfiguracionResponse alertas() {
        return configuracionService.obtener();
    }
}
