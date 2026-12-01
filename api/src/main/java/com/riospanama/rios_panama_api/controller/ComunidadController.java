package com.riospanama.rios_panama_api.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.riospanama.rios_panama_api.dto.CanalResponse;
import com.riospanama.rios_panama_api.dto.MensajeRequest;
import com.riospanama.rios_panama_api.dto.MensajeResponse;
import com.riospanama.rios_panama_api.service.ComunidadService;

/**
 * Comunidad: canales de conversación por río. El canal "General" usa el id 0.
 * Leer es libre (se puede explorar sin cuenta); escribir, borrar y reportar
 * requieren iniciar sesión (ver SeguridadConfig).
 */
@RestController
@RequestMapping("/api/comunidad")
public class ComunidadController {

    private final ComunidadService comunidadService;

    public ComunidadController(ComunidadService comunidadService) {
        this.comunidadService = comunidadService;
    }

    // GET /api/comunidad/canales?vistos=0:15,3:22&yo=5
    // vistos: "canal:último mensaje visto", separados por coma (lo guarda la app en el dispositivo).
    // yo: id del usuario, solo para no contar sus propios mensajes como no leídos.
    @GetMapping("/canales")
    public List<CanalResponse> canales(@RequestParam(required = false) String vistos,
                                       @RequestParam(required = false) Long yo) {
        return comunidadService.listarCanales(leerVistos(vistos), yo);
    }

    // GET /api/comunidad/canales/3/mensajes            -> los 30 más recientes
    // GET /api/comunidad/canales/3/mensajes?antesDe=40 -> los 30 anteriores al mensaje 40
    // GET /api/comunidad/canales/3/mensajes?despuesDe=55 -> solo los nuevos
    @GetMapping("/canales/{canal}/mensajes")
    public List<MensajeResponse> mensajes(@PathVariable long canal,
                                          @RequestParam(required = false) Long antesDe,
                                          @RequestParam(required = false) Long despuesDe) {
        return comunidadService.mensajes(canal, antesDe, despuesDe);
    }

    // POST /api/comunidad/canales/3/mensajes  { "texto": "..." }  -> 201
    // 400 texto vacío o muy largo; 429 si escribe más de un mensaje cada 5 segundos.
    @PostMapping("/canales/{canal}/mensajes")
    @ResponseStatus(HttpStatus.CREATED)
    public MensajeResponse publicar(@PathVariable long canal, @RequestBody MensajeRequest solicitud,
                                    @AuthenticationPrincipal Jwt jwt) {
        return comunidadService.publicar(canal, solicitud.texto(), Long.valueOf(jwt.getSubject()));
    }

    // DELETE /api/comunidad/mensajes/12 -> 204. Solo el autor o un ADMIN (si no, 403).
    @DeleteMapping("/mensajes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        boolean esAdmin = "ADMIN".equals(jwt.getClaimAsString("rol"));
        comunidadService.borrar(id, Long.valueOf(jwt.getSubject()), esAdmin);
    }

    // POST /api/comunidad/mensajes/12/reportar -> 204. Una vez por persona.
    @PostMapping("/mensajes/{id}/reportar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reportar(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        comunidadService.reportar(id, Long.valueOf(jwt.getSubject()));
    }

    // "0:15,3:22" -> {0=15, 3=22}. Ignora lo que no tenga ese formato.
    private static Map<Long, Long> leerVistos(String texto) {
        Map<Long, Long> vistos = new HashMap<>();
        if (texto == null || texto.isBlank()) return vistos;
        for (String par : texto.split(",")) {
            String[] partes = par.split(":");
            if (partes.length != 2) continue;
            try {
                vistos.put(Long.parseLong(partes[0].trim()), Long.parseLong(partes[1].trim()));
            } catch (NumberFormatException e) {
                // valor inválido: se ignora
            }
            if (vistos.size() >= 200) break;
        }
        return vistos;
    }
}
