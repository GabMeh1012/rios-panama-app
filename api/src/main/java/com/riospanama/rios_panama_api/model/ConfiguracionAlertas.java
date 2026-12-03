package com.riospanama.rios_panama_api.model;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Regla de la alerta de foco crítico (tabla configuracion_alertas, V15). Tiene una sola fila (id = 1).
 * Un río es foco crítico si tiene minReportes o más reportes abiertos creados hoy o en los
 * ventanaDias días anteriores (hora de Panamá).
 */
@Entity
@Table(name = "configuracion_alertas")
public class ConfiguracionAlertas {

    public static final short ID = 1;
    public static final int MIN_REPORTES_POR_DEFECTO = 3;
    public static final int VENTANA_DIAS_POR_DEFECTO = 30;

    @Id
    private Short id = ID;

    @Column(name = "min_reportes", nullable = false)
    private int minReportes = MIN_REPORTES_POR_DEFECTO;

    @Column(name = "ventana_dias", nullable = false)
    private int ventanaDias = VENTANA_DIAS_POR_DEFECTO;

    // Si el panel muestra las alertas en su campanita.
    @Column(nullable = false)
    private boolean campanita = true;

    @Column(name = "actualizado_en", nullable = false)
    private Instant actualizadoEn = Instant.now();

    // Id del administrador que la cambió por última vez (null si nadie la ha cambiado).
    @Column(name = "actualizado_por")
    private Long actualizadoPor;

    public Short getId() { return id; }

    public int getMinReportes() { return minReportes; }
    public void setMinReportes(int minReportes) { this.minReportes = minReportes; }

    public int getVentanaDias() { return ventanaDias; }
    public void setVentanaDias(int ventanaDias) { this.ventanaDias = ventanaDias; }

    public boolean isCampanita() { return campanita; }
    public void setCampanita(boolean campanita) { this.campanita = campanita; }

    public Instant getActualizadoEn() { return actualizadoEn; }
    public void setActualizadoEn(Instant actualizadoEn) { this.actualizadoEn = actualizadoEn; }

    public Long getActualizadoPor() { return actualizadoPor; }
    public void setActualizadoPor(Long actualizadoPor) { this.actualizadoPor = actualizadoPor; }
}
