package com.riospanama.rios_panama_api.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.AuthResponse;
import com.riospanama.rios_panama_api.dto.LoginRequest;
import com.riospanama.rios_panama_api.dto.RegistroRequest;
import com.riospanama.rios_panama_api.dto.UsuarioResponse;
import com.riospanama.rios_panama_api.model.Usuario;
import com.riospanama.rios_panama_api.repository.UsuarioRepository;

/**
 * Registro e inicio de sesión.
 *
 * Reglas de la contraseña (solo al registrarse): mínimo 6 caracteres, al menos
 * una mayúscula, un número y un carácter especial (cualquier símbolo que no sea
 * letra ni número). Las mismas reglas se muestran en la app (src/data/api.js).
 */
@Service
public class AuthService {

    public static final int CLAVE_MINIMO = 6;
    // BCrypt solo usa los primeros 72 bytes; con 64 caracteres hay margen de sobra.
    public static final int CLAVE_MAXIMO = 64;

    private static final Pattern MAYUSCULA = Pattern.compile("\\p{Lu}");
    private static final Pattern NUMERO = Pattern.compile("\\p{N}");
    private static final Pattern ESPECIAL = Pattern.compile("[^\\p{L}\\p{N}\\s]");
    private static final Pattern CORREO = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private static final String CREDENCIALES_INVALIDAS = "Correo o contraseña incorrectos";

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final Duration duracionSesion;
    // Hash de relleno: si el correo no existe se compara igual, para tardar lo mismo
    // y no revelar qué correos están registrados.
    private final String hashDeRelleno;
    // Login: intentos fallidos por correo + IP. Registro: intentos por IP.
    private final LimiteIntentos intentosLogin;
    private final LimiteIntentos intentosRegistro;

    public AuthService(UsuarioRepository usuarioRepository,
                       PasswordEncoder passwordEncoder,
                       JwtEncoder jwtEncoder,
                       @Value("${app.jwt.dias:7}") long diasSesion,
                       @Value("${app.intentos.login:3}") int maximoLogin,
                       @Value("${app.intentos.registro:3}") int maximoRegistro,
                       @Value("${app.intentos.minutos:15}") long minutosEspera) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.duracionSesion = Duration.ofDays(diasSesion);
        Duration espera = Duration.ofMinutes(minutosEspera);
        this.intentosLogin = new LimiteIntentos(maximoLogin, espera, Clock.systemUTC());
        this.intentosRegistro = new LimiteIntentos(maximoRegistro, espera, Clock.systemUTC());
        this.hashDeRelleno = passwordEncoder.encode("relleno-para-comparar");
    }

    @Transactional
    public AuthResponse registrar(RegistroRequest req, String ip) {
        String nombre = req.nombre() == null ? "" : req.nombre().trim();
        String correo = normalizarCorreo(req.correo());
        String clave = req.clave() == null ? "" : req.clave();

        if (nombre.isEmpty() || nombre.length() > 120) {
            throw error(HttpStatus.BAD_REQUEST, "Ingresa tu nombre (máximo 120 caracteres).");
        }
        if (correo.length() > 255 || !CORREO.matcher(correo).matches()) {
            throw error(HttpStatus.BAD_REQUEST, "Ingresa un correo electrónico válido.");
        }
        String problemaClave = revisarClave(clave);
        if (problemaClave != null) {
            throw error(HttpStatus.BAD_REQUEST, problemaClave);
        }
        // Los datos con errores de formato no gastan intentos; desde aquí sí cuenta.
        intentosRegistro.contar(ip);
        if (usuarioRepository.findByCorreoIgnoreCase(correo).isPresent()) {
            throw error(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo.");
        }

        Usuario usuario = new Usuario();
        usuario.setNombre(nombre);
        usuario.setCorreo(correo);
        usuario.setClaveHash(passwordEncoder.encode(clave));
        try {
            usuario = usuarioRepository.saveAndFlush(usuario);
        } catch (DataIntegrityViolationException e) {
            // Dos registros con el mismo correo al mismo tiempo: el índice único lo frena.
            throw error(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo.");
        }
        return new AuthResponse(generarToken(usuario), aRespuesta(usuario));
    }

    @Transactional(readOnly = true)
    public AuthResponse iniciarSesion(LoginRequest req, String ip) {
        String correo = normalizarCorreo(req.correo());
        String clave = req.clave() == null ? "" : req.clave();

        // Ninguna cuenta tiene un correo o una contraseña tan largos.
        if (correo.length() > 255 || clave.length() > CLAVE_MAXIMO) {
            throw error(HttpStatus.UNAUTHORIZED, CREDENCIALES_INVALIDAS);
        }
        String claveIntentos = correo + "|" + ip;
        intentosLogin.contar(claveIntentos);

        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(correo).orElse(null);
        boolean claveCorrecta = passwordEncoder.matches(clave,
                usuario != null ? usuario.getClaveHash() : hashDeRelleno);
        if (usuario == null || !claveCorrecta) {
            throw error(HttpStatus.UNAUTHORIZED, CREDENCIALES_INVALIDAS);
        }
        intentosLogin.olvidar(claveIntentos);
        // Solo se avisa del bloqueo con la contraseña correcta: así no se revela qué cuentas existen.
        if (usuario.isBloqueado()) {
            throw error(HttpStatus.FORBIDDEN, ControlAcceso.CUENTA_SUSPENDIDA);
        }
        return new AuthResponse(generarToken(usuario), aRespuesta(usuario));
    }

    // Datos del usuario dueño del token (GET /api/auth/yo).
    @Transactional(readOnly = true)
    public UsuarioResponse buscarPorId(Long id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> error(HttpStatus.UNAUTHORIZED, "La sesión ya no es válida. Inicia sesión de nuevo."));
        if (usuario.isBloqueado()) {
            throw error(HttpStatus.FORBIDDEN, ControlAcceso.CUENTA_SUSPENDIDA);
        }
        return aRespuesta(usuario);
    }

    /** Devuelve qué regla no cumple la contraseña, o null si las cumple todas. */
    public static String revisarClave(String clave) {
        if (clave.length() < CLAVE_MINIMO) return "La contraseña debe tener al menos " + CLAVE_MINIMO + " caracteres.";
        if (clave.length() > CLAVE_MAXIMO) return "La contraseña puede tener como máximo " + CLAVE_MAXIMO + " caracteres.";
        if (!MAYUSCULA.matcher(clave).find()) return "La contraseña debe tener al menos una letra mayúscula.";
        if (!NUMERO.matcher(clave).find()) return "La contraseña debe tener al menos un número.";
        if (!ESPECIAL.matcher(clave).find()) return "La contraseña debe tener al menos un carácter especial (por ejemplo ! @ # $ . _ -).";
        return null;
    }

    private String generarToken(Usuario usuario) {
        Instant ahora = Instant.now();
        JwtClaimsSet datos = JwtClaimsSet.builder()
                .issuer("rios-panama-api")
                .subject(String.valueOf(usuario.getId()))   // el id del usuario
                .issuedAt(ahora)
                .expiresAt(ahora.plus(duracionSesion))
                .claim("nombre", usuario.getNombre())
                .claim("rol", usuario.getRol())
                .build();
        JwsHeader cabecera = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(cabecera, datos)).getTokenValue();
    }

    private static String normalizarCorreo(String correo) {
        return correo == null ? "" : correo.trim().toLowerCase(Locale.ROOT);
    }

    private static UsuarioResponse aRespuesta(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNombre(), u.getCorreo(), u.getRol());
    }

    private static ResponseStatusException error(HttpStatus estado, String mensaje) {
        return new ResponseStatusException(estado, mensaje);
    }
}
