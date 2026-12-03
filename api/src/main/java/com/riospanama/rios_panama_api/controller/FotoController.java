package com.riospanama.rios_panama_api.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.riospanama.rios_panama_api.dto.FotoResponse;
import com.riospanama.rios_panama_api.service.ControlAcceso;
import com.riospanama.rios_panama_api.service.FotoService;

/**
 * Subida de la foto de un reporte (requiere iniciar sesión con una cuenta no bloqueada).
 * La app primero sube la foto aquí y luego crea el reporte con el enlace recibido.
 */
@RestController
@RequestMapping("/api/fotos")
public class FotoController {

    private final FotoService fotoService;
    private final ControlAcceso acceso;

    public FotoController(FotoService fotoService, ControlAcceso acceso) {
        this.fotoService = fotoService;
        this.acceso = acceso;
    }

    // POST /api/fotos  (formulario con el archivo en el campo "foto") -> 201 { url, bytes, ancho, alto }
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public FotoResponse subir(@RequestParam("foto") MultipartFile foto, @AuthenticationPrincipal Jwt jwt) {
        acceso.activo(Long.valueOf(jwt.getSubject()));
        return fotoService.subir(foto);
    }
}
