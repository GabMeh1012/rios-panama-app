package com.riospanama.rios_panama_api.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "rios")
public class Rio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String nombre;

    @Column(length = 120)
    private String provincia;

    @Column(length = 120)
    private String corregimiento;

    // Punto de referencia del río (V4). La app lo usa para reconocer el río más cercano al pin.
    @Column(precision = 9, scale = 6)
    private BigDecimal lat;

    @Column(precision = 9, scale = 6)
    private BigDecimal lng;

    // Información general (V4). Fuente: ETESA, cuencas hidrográficas de Panamá.
    @Column(length = 150)
    private String cuenca;

    @Column(length = 30)
    private String superficie;

    @Column(length = 30)
    private String longitud;

    @Column(length = 30)
    private String vertiente;

    @Column(name = "uso_principal", columnDefinition = "text")
    private String usoPrincipal;

    // De dónde sale la información general (V17).
    @Column(length = 200)
    private String fuente;

    public String getFuente() { return fuente; }
    public void setFuente(String fuente) { this.fuente = fuente; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getProvincia() { return provincia; }
    public void setProvincia(String provincia) { this.provincia = provincia; }

    public String getCorregimiento() { return corregimiento; }
    public void setCorregimiento(String corregimiento) { this.corregimiento = corregimiento; }

    public BigDecimal getLat() { return lat; }
    public void setLat(BigDecimal lat) { this.lat = lat; }

    public BigDecimal getLng() { return lng; }
    public void setLng(BigDecimal lng) { this.lng = lng; }

    public String getCuenca() { return cuenca; }
    public void setCuenca(String cuenca) { this.cuenca = cuenca; }

    public String getSuperficie() { return superficie; }
    public void setSuperficie(String superficie) { this.superficie = superficie; }

    public String getLongitud() { return longitud; }
    public void setLongitud(String longitud) { this.longitud = longitud; }

    public String getVertiente() { return vertiente; }
    public void setVertiente(String vertiente) { this.vertiente = vertiente; }

    public String getUsoPrincipal() { return usoPrincipal; }
    public void setUsoPrincipal(String usoPrincipal) { this.usoPrincipal = usoPrincipal; }
}
