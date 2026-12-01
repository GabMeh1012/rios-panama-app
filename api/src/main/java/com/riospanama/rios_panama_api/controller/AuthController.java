package com.riospanama.rios_panama_api.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.riospanama.rios_panama_api.dto.AuthResponse;
import com.riospanama.rios_panama_api.dto.LoginRequest;
import com.riospanama.rios_panama_api.dto.RegistroRequest;
import com.riospanama.rios_panama_api.dto.UsuarioResponse;
import com.riospanama.rios_panama_api.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // POST /api/auth/registro -> crea la cuenta y devuelve el token (HTTP 201).
    // 400 si un dato no es válido; 409 si el correo ya está registrado; 429 si hay demasiados intentos.
    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse registrar(@RequestBody RegistroRequest solicitud, HttpServletRequest pedido) {
        return authService.registrar(solicitud, pedido.getRemoteAddr());
    }

    // POST /api/auth/login -> devuelve el token. 401 si el correo o la contraseña no coinciden;
    // 429 si hay demasiados intentos.
    @PostMapping("/login")
    public AuthResponse iniciarSesion(@RequestBody LoginRequest solicitud, HttpServletRequest pedido) {
        return authService.iniciarSesion(solicitud, pedido.getRemoteAddr());
    }

    // GET /api/auth/yo -> datos del usuario dueño del token. La app lo usa al abrirse
    // para comprobar que la sesión guardada sigue siendo válida.
    @GetMapping("/yo")
    public UsuarioResponse yo(@AuthenticationPrincipal Jwt jwt) {
        return authService.buscarPorId(Long.valueOf(jwt.getSubject()));
    }
}
