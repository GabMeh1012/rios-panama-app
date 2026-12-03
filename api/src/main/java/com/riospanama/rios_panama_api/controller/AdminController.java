package com.riospanama.rios_panama_api.controller;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.riospanama.rios_panama_api.dto.AdminDtos.BloqueoRequest;
import com.riospanama.rios_panama_api.dto.AdminDtos.ConfiguracionRequest;
import com.riospanama.rios_panama_api.dto.AdminDtos.ConfiguracionResponse;
import com.riospanama.rios_panama_api.dto.AdminDtos.EstadoGrupoRequest;
import com.riospanama.rios_panama_api.dto.AdminDtos.EstadoGrupoResponse;
import com.riospanama.rios_panama_api.dto.AdminDtos.EstadoRequest;
import com.riospanama.rios_panama_api.dto.AdminDtos.Estadisticas;
import com.riospanama.rios_panama_api.dto.AdminDtos.ReporteAdmin;
import com.riospanama.rios_panama_api.dto.AdminDtos.RioRequest;
import com.riospanama.rios_panama_api.dto.AdminDtos.RolRequest;
import com.riospanama.rios_panama_api.dto.AdminDtos.UsuarioAdmin;
import com.riospanama.rios_panama_api.dto.CambioEstadoResponse;
import com.riospanama.rios_panama_api.service.AdminReporteService;
import com.riospanama.rios_panama_api.service.AdminUsuarioService;
import com.riospanama.rios_panama_api.service.ConfiguracionService;

/**
 * Panel de administración. Todas las rutas requieren iniciar sesión, y cada servicio comprueba
 * en la base de datos que la cuenta tenga el rol ADMIN y no esté bloqueada (si no: 403).
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminReporteService reportes;
    private final AdminUsuarioService usuarios;
    private final ConfiguracionService configuracion;

    public AdminController(AdminReporteService reportes, AdminUsuarioService usuarios, ConfiguracionService configuracion) {
        this.reportes = reportes;
        this.usuarios = usuarios;
        this.configuracion = configuracion;
    }

    private static Long yo(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    // ----- Reportes -----

    // GET /api/admin/reportes -> todos, incluidos los rechazados.
    @GetMapping("/reportes")
    public List<ReporteAdmin> reportes(@AuthenticationPrincipal Jwt jwt) {
        return reportes.listar(yo(jwt));
    }

    @GetMapping("/reportes/{id}")
    public ReporteAdmin reporte(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return reportes.obtener(id, yo(jwt));
    }

    @GetMapping("/reportes/{id}/historial")
    public List<CambioEstadoResponse> historial(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return reportes.historial(id, yo(jwt));
    }

    // PATCH /api/admin/reportes/12/estado  { "estado": "rechazado", "motivo": "Reporte duplicado" }
    @PatchMapping("/reportes/{id}/estado")
    public ReporteAdmin cambiarEstado(@PathVariable Long id, @RequestBody EstadoRequest solicitud,
                                      @AuthenticationPrincipal Jwt jwt) {
        return reportes.cambiarEstado(id, solicitud.estado(), solicitud.motivo(), yo(jwt));
    }

    // POST /api/admin/reportes/estado  { "ids": [1, 2], "estado": "atendido" }
    @PostMapping("/reportes/estado")
    public EstadoGrupoResponse cambiarEstados(@RequestBody EstadoGrupoRequest solicitud, @AuthenticationPrincipal Jwt jwt) {
        return reportes.cambiarEstados(solicitud.ids(), solicitud.estado(), solicitud.motivo(), yo(jwt));
    }

    // PATCH /api/admin/reportes/12/rio  { "rioId": 14 }  (null = "Punto sin identificar")
    @PatchMapping("/reportes/{id}/rio")
    public ReporteAdmin asignarRio(@PathVariable Long id, @RequestBody RioRequest solicitud, @AuthenticationPrincipal Jwt jwt) {
        return reportes.asignarRio(id, solicitud.rioId(), yo(jwt));
    }

    // GET /api/admin/reportes.csv?estado=nuevo&rioId=3&desde=2026-11-01&hasta=2026-11-30 (todos opcionales)
    @GetMapping("/reportes.csv")
    public ResponseEntity<byte[]> csv(@RequestParam(required = false) String estado,
                                      @RequestParam(required = false) Long rioId,
                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
                                      @AuthenticationPrincipal Jwt jwt) {
        byte[] contenido = reportes.csv(estado, rioId, desde, hasta, yo(jwt)).getBytes(StandardCharsets.UTF_8);
        String nombre = "reportes-rios-pty-" + LocalDate.now() + ".csv";
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nombre).build().toString())
                .body(contenido);
    }

    // GET /api/admin/estadisticas?rioId=3  (sin rioId: todos los ríos)
    @GetMapping("/estadisticas")
    public Estadisticas estadisticas(@RequestParam(required = false) Long rioId, @AuthenticationPrincipal Jwt jwt) {
        return reportes.estadisticas(rioId, yo(jwt));
    }

    // ----- Regla del foco crítico -----

    @GetMapping("/configuracion/alertas")
    public ConfiguracionResponse configuracion(@AuthenticationPrincipal Jwt jwt) {
        return configuracion.obtener();
    }

    @PutMapping("/configuracion/alertas")
    public ConfiguracionResponse guardarConfiguracion(@RequestBody ConfiguracionRequest solicitud, @AuthenticationPrincipal Jwt jwt) {
        return configuracion.guardar(solicitud, yo(jwt));
    }

    // ----- Cuentas -----

    // GET /api/admin/usuarios?q=ana&admins=true&bloqueados=false
    @GetMapping("/usuarios")
    public List<UsuarioAdmin> usuarios(@RequestParam(required = false) String q,
                                       @RequestParam(defaultValue = "false") boolean admins,
                                       @RequestParam(defaultValue = "false") boolean bloqueados,
                                       @AuthenticationPrincipal Jwt jwt) {
        return usuarios.buscar(q, admins, bloqueados, yo(jwt));
    }

    // PATCH /api/admin/usuarios/5/rol  { "rol": "ADMIN" }
    @PatchMapping("/usuarios/{id}/rol")
    public UsuarioAdmin cambiarRol(@PathVariable Long id, @RequestBody RolRequest solicitud, @AuthenticationPrincipal Jwt jwt) {
        return usuarios.cambiarRol(id, solicitud.rol(), yo(jwt));
    }

    // PATCH /api/admin/usuarios/5/bloqueo  { "bloqueado": true }
    @PatchMapping("/usuarios/{id}/bloqueo")
    public UsuarioAdmin cambiarBloqueo(@PathVariable Long id, @RequestBody BloqueoRequest solicitud, @AuthenticationPrincipal Jwt jwt) {
        return usuarios.cambiarBloqueo(id, solicitud.bloqueado(), yo(jwt));
    }
}
