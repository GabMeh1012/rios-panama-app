package com.riospanama.rios_panama_api.config;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

/**
 * Reglas de seguridad de la API.
 *
 * - Ver reportes y ríos: libre (se puede explorar sin cuenta).
 * - Registrarse e iniciar sesión: libre.
 * - Leer la Comunidad (canales y mensajes): libre.
 * - Crear reportes, escribir/borrar/reportar mensajes y consultar "quién soy":
 *   requiere iniciar sesión (token JWT).
 * - Crear ríos y el panel (/api/admin/**): solo administradores (rol ADMIN en la base de datos).
 * - Una cuenta bloqueada no puede hacer cambios (ver ControlAcceso).
 *
 * La sesión no se guarda en el servidor: la app envía el token en cada petición
 * (cabecera "Authorization: Bearer <token>"). Así funciona igual en la web y,
 * más adelante, en una app de teléfono.
 */
@Configuration
public class SeguridadConfig {

    @Bean
    public SecurityFilterChain filtroSeguridad(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)          // API sin cookies: CSRF no aplica
            .cors(Customizer.withDefaults())                // usa CorsConfig
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(reglas -> reglas
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/registro", "/api/auth/login").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/reportes", "/api/rios", "/api/rios/focos-criticos").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/reportes/*/historial").permitAll() // historial de estados: público
                .requestMatchers(HttpMethod.GET, "/api/comunidad/**").permitAll()   // leer la Comunidad sin cuenta
                .requestMatchers(HttpMethod.GET, "/api/configuracion/alertas").permitAll() // regla del foco crítico
                // Lo demás requiere sesión. Crear ríos y las rutas /api/admin/** exigen además el rol ADMIN,
                // comprobado en la base de datos en cada petición (ver ControlAcceso).
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(jwt -> jwt.jwtAuthenticationConverter(convertidorRoles())));
        return http.build();
    }

    // Convierte el dato "rol" del token (CIUDADANO o ADMIN) en un permiso de Spring (ROLE_ADMIN...).
    private JwtAuthenticationConverter convertidorRoles() {
        JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("rol");
        roles.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter convertidor = new JwtAuthenticationConverter();
        convertidor.setJwtGrantedAuthoritiesConverter(roles);
        return convertidor;
    }

    // Clave secreta para firmar los tokens. Viene de la variable de entorno JWT_SECRET.
    @Bean
    public SecretKey claveJwt(@Value("${app.jwt.secret}") String secreto) {
        byte[] bytes = secreto.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET debe tener al menos 32 caracteres.");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    public JwtEncoder jwtEncoder(SecretKey claveJwt) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(claveJwt));
    }

    @Bean
    public JwtDecoder jwtDecoder(SecretKey claveJwt) {
        return NimbusJwtDecoder.withSecretKey(claveJwt).macAlgorithm(MacAlgorithm.HS256).build();
    }

    // Cifrado de contraseñas: BCrypt. En la base solo se guarda el resultado (clave_hash).
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
