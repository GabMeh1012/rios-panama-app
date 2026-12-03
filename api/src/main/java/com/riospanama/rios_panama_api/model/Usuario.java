package com.riospanama.rios_panama_api.model;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, length = 255)
    private String correo;

    // Hash BCrypt. Nunca se guarda ni se devuelve la contraseña en texto plano.
    @Column(name = "clave_hash", nullable = false, length = 100)
    private String claveHash;

    @Column(nullable = false, length = 20)
    private String rol = "CIUDADANO";

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn;

    // Cuenta bloqueada desde el panel (V16). No puede iniciar sesión ni hacer cambios.
    @Column(nullable = false)
    private boolean bloqueado = false;

    @Column(name = "bloqueado_en")
    private Instant bloqueadoEn;

    @PrePersist
    void antesDeGuardar() {
        if (creadoEn == null) {
            creadoEn = Instant.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }

    public String getClaveHash() { return claveHash; }
    public void setClaveHash(String claveHash) { this.claveHash = claveHash; }

    public String getRol() { return rol; }
    public void setRol(String rol) { this.rol = rol; }

    public Instant getCreadoEn() { return creadoEn; }
    public void setCreadoEn(Instant creadoEn) { this.creadoEn = creadoEn; }

    public boolean isBloqueado() { return bloqueado; }
    public Instant getBloqueadoEn() { return bloqueadoEn; }

    // Bloquea o desbloquea la cuenta; la fecha va siempre de acuerdo con el estado (regla de V16).
    public void setBloqueado(boolean bloqueado) {
        this.bloqueado = bloqueado;
        this.bloqueadoEn = bloqueado ? Instant.now() : null;
    }

    public boolean esAdministrador() { return "ADMIN".equals(rol); }
}
