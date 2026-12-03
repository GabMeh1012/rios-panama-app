package com.riospanama.rios_panama_api.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Permite que la app React llame a esta API desde el navegador.
 * Los origenes permitidos se configuran con la variable de entorno APP_CORS_ORIGENES
 * (varios separados por coma). Si no existe, solo se acepta la app local.
 */
@Configuration
public class CorsConfig {

    @Value("${app.cors.origenes:http://localhost:5173,http://127.0.0.1:5173}")
    private List<String> origenes;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(origenes);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}