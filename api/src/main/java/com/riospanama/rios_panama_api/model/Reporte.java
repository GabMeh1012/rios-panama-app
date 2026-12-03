package com.riospanama.rios_panama_api.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

import org.hibernate.annotations.Formula;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "reportes")
public class Reporte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Puede ser null si el reporte es anónimo o el usuario fue eliminado.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    // null = "Punto sin identificar".
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rio_id")
    private Rio rio;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal lat;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal lng;

    // leve | moderado | critico
    @Column(nullable = false, length = 10)
    private String severidad;

    // nuevo | en revisión | enviado a autoridad | atendido | rechazado (ver EstadosReporte)
    @Column(nullable = false, length = 30)
    private String estado = "nuevo";

    @Column(columnDefinition = "text")
    private String descripcion;

    @Column(name = "otra_marca", length = 100)
    private String otraMarca;

    @Column(name = "foto_url", columnDefinition = "text")
    private String fotoUrl;

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn;

    @ManyToMany
    @JoinTable(
        name = "reporte_tipos",
        joinColumns = @JoinColumn(name = "reporte_id"),
        inverseJoinColumns = @JoinColumn(name = "tipo_id"))
    private Set<TipoContaminacion> tipos = new HashSet<>();

    @ManyToMany
    @JoinTable(
        name = "reporte_marcas",
        joinColumns = @JoinColumn(name = "reporte_id"),
        inverseJoinColumns = @JoinColumn(name = "marca_id"))
    private Set<Marca> marcas = new HashSet<>();

    // Número de confirmaciones ("Yo también"), contado en la tabla confirmaciones.
    // Es solo de lectura: se calcula al consultar. En un reporte recién creado vale null (0).
    @Formula("(select count(*) from confirmaciones c where c.reporte_id = id)")
    private Integer confirmaciones;

    @PrePersist
    void antesDeGuardar() {
        if (creadoEn == null) {
            creadoEn = Instant.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

    public Rio getRio() { return rio; }
    public void setRio(Rio rio) { this.rio = rio; }

    public BigDecimal getLat() { return lat; }
    public void setLat(BigDecimal lat) { this.lat = lat; }

    public BigDecimal getLng() { return lng; }
    public void setLng(BigDecimal lng) { this.lng = lng; }

    public String getSeveridad() { return severidad; }
    public void setSeveridad(String severidad) { this.severidad = severidad; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public String getOtraMarca() { return otraMarca; }
    public void setOtraMarca(String otraMarca) { this.otraMarca = otraMarca; }

    public String getFotoUrl() { return fotoUrl; }
    public void setFotoUrl(String fotoUrl) { this.fotoUrl = fotoUrl; }

    public Instant getCreadoEn() { return creadoEn; }
    public void setCreadoEn(Instant creadoEn) { this.creadoEn = creadoEn; }

    public Set<TipoContaminacion> getTipos() { return tipos; }
    public void setTipos(Set<TipoContaminacion> tipos) { this.tipos = tipos; }

    public int getConfirmaciones() { return confirmaciones == null ? 0 : confirmaciones; }

    public Set<Marca> getMarcas() { return marcas; }
    public void setMarcas(Set<Marca> marcas) { this.marcas = marcas; }
}
