package com.riospanama.rios_panama_api.model;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * Mensaje de la Comunidad. Pertenece al canal de un río (rio) o, si rio es null,
 * al canal "General". Tabla creada en V5; columnas oculto y es_ejemplo en V8.
 */
@Entity
@Table(name = "comentarios")
public class Comentario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Autor. Puede quedar null si el usuario se elimina (el mensaje se conserva).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    // Canal: el río. null = canal "General".
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rio_id")
    private Rio rio;

    @Column(nullable = false, length = 1000)
    private String texto;

    // true cuando 3 personas distintas lo reportaron: deja de mostrarse.
    @Column(nullable = false)
    private boolean oculto = false;

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn;

    @PrePersist
    void antesDeGuardar() {
        if (creadoEn == null) {
            creadoEn = Instant.now();
        }
    }

    public Long getId() { return id; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

    public Rio getRio() { return rio; }
    public void setRio(Rio rio) { this.rio = rio; }

    public String getTexto() { return texto; }
    public void setTexto(String texto) { this.texto = texto; }

    public boolean isOculto() { return oculto; }
    public void setOculto(boolean oculto) { this.oculto = oculto; }

    public Instant getCreadoEn() { return creadoEn; }
}
