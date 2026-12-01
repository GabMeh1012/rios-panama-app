package com.riospanama.rios_panama_api.config;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Devuelve los errores de la API como JSON con un mensaje claro, por ejemplo:
 * { "mensaje": "Correo o contraseña incorrectos" }
 * La app de React muestra ese mensaje en pantalla.
 */
@RestControllerAdvice
public class ManejoErrores {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> manejar(ResponseStatusException e) {
        String mensaje = e.getReason() != null ? e.getReason() : "No se pudo completar la solicitud";
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("mensaje", mensaje));
    }

    // Un dato no cumple las reglas del DTO (@Size, @NotNull...): se muestra el mensaje de esa regla.
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> datosNoValidos(MethodArgumentNotValidException e) {
        String mensaje = e.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getDefaultMessage())
                .filter(texto -> texto != null && !texto.isBlank())
                .findFirst()
                .orElse("Revisa los datos e inténtalo de nuevo.");
        return ResponseEntity.badRequest().body(Map.of("mensaje", mensaje));
    }

    // El JSON no se puede leer, o la dirección lleva un dato del tipo equivocado (p. ej. un id con letras).
    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, String>> datosIlegibles(Exception e) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "Los datos enviados no son válidos."));
    }

    // Foto más grande que el límite de spring.servlet.multipart.max-file-size.
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> fotoMuyGrande(MaxUploadSizeExceededException e) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(Map.of("mensaje", "La foto es demasiado grande. Prueba con otra foto."));
    }

    // Falta el archivo en el formulario de subida de foto.
    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<Map<String, String>> sinFoto(MissingServletRequestPartException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("mensaje", "Agrega una foto del río."));
    }
}
