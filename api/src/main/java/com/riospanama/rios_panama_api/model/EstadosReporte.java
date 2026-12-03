package com.riospanama.rios_panama_api.model;

import java.util.List;
import java.util.Set;

/**
 * Estados de un reporte (tabla reportes, columna estado; ver V14).
 *
 *   nuevo                -> recién creado
 *   en revisión          -> un administrador lo está revisando
 *   enviado a autoridad  -> escalado por un ciudadano o por un administrador
 *   atendido             -> resuelto
 *   rechazado            -> no válido; no se muestra al público y exige un motivo
 *
 * Abiertos: nuevo, en revisión y enviado a autoridad. Son los que cuentan como
 * "activos" para el foco crítico. Cerrados: atendido y rechazado.
 */
public final class EstadosReporte {

    public static final String NUEVO = "nuevo";
    public static final String EN_REVISION = "en revisión";
    public static final String ENVIADO = "enviado a autoridad";
    public static final String ATENDIDO = "atendido";
    public static final String RECHAZADO = "rechazado";

    /** En el orden en que avanza un reporte. */
    public static final List<String> TODOS = List.of(NUEVO, EN_REVISION, ENVIADO, ATENDIDO, RECHAZADO);
    public static final Set<String> ABIERTOS = Set.of(NUEVO, EN_REVISION, ENVIADO);

    private EstadosReporte() {
    }

    public static boolean esValido(String estado) {
        return estado != null && TODOS.contains(estado);
    }

    public static boolean esAbierto(String estado) {
        return ABIERTOS.contains(estado);
    }

    /**
     * Cambios que puede hacer un administrador:
     *   * Un reporte abierto pasa a cualquier otro estado.
     *   * Uno cerrado (atendido o rechazado) solo se reabre: vuelve a "nuevo".
     */
    public static boolean adminPuedeCambiar(String actual, String nuevo) {
        if (!esValido(nuevo) || nuevo.equals(actual)) return false;
        return esAbierto(actual) || NUEVO.equals(nuevo);
    }
}
