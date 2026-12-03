package com.riospanama.rios_panama_api.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Permite que la app React (Vite, puerto 5173) llame a esta API desde el navegador.
 * Spring Security (SeguridadConfig) usa esta misma configuración.
 * Si pruebas desde el celular con la URL "Network" de Vite, agrega aquí ese origen,
 * por ejemplo "http://192.168.1.50:5173".
 */
@Configuration
public class CorsConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:5173", "http://127.0.0.1:5173"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")); // PATCH: cambiar estado
        // "Authorization" lleva el token de sesión; "Content-Type" el JSON.
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        // Para que el panel lea el nombre del archivo al descargar el CSV.
        config.setExposedHeaders(List.of("Content-Disposition"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
