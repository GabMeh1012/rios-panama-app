package com.riospanama.rios_panama_api.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Cuenta intentos por clave (por ejemplo, correo + IP). Al superar el máximo, responde
 * 429 hasta que pase el tiempo de espera desde el último intento permitido.
 *
 * Se guarda en memoria: se reinicia al reiniciar la API y no se comparte entre varios servidores.
 */
public class LimiteIntentos {

    private static final int CLAVES_MAXIMAS = 10_000; // evita que la memoria crezca sin fin

    private record Registro(int intentos, Instant vence) {
    }

    private final int maximo;
    private final Duration espera;
    private final Clock reloj;
    private final Map<String, Registro> registros = new HashMap<>();

    public LimiteIntentos(int maximo, Duration espera, Clock reloj) {
        this.maximo = maximo;
        this.espera = espera;
        this.reloj = reloj;
    }

    /**
     * Cuenta un intento ANTES de procesarlo (así varios pedidos simultáneos no se saltan
     * el límite). Si ya no quedan intentos, lanza 429.
     */
    public synchronized void contar(String clave) {
        Instant ahora = reloj.instant();
        Registro actual = registros.get(clave);
        if (actual != null && !actual.vence().isAfter(ahora)) {
            registros.remove(clave);
            actual = null;
        }
        if (actual != null && actual.intentos() >= maximo) {
            long segundos = Duration.between(ahora, actual.vence()).toSeconds();
            long minutos = Math.max(1, (segundos + 59) / 60);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Demasiados intentos. Espera " + minutos + (minutos == 1 ? " minuto" : " minutos")
                            + " e inténtalo de nuevo.");
        }
        if (actual == null && registros.size() >= CLAVES_MAXIMAS) {
            registros.values().removeIf(r -> !r.vence().isAfter(ahora));
            if (registros.size() >= CLAVES_MAXIMAS) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "El servidor está recibiendo demasiados intentos. Inténtalo más tarde.");
            }
        }
        int intentos = actual == null ? 1 : actual.intentos() + 1;
        registros.put(clave, new Registro(intentos, ahora.plus(espera)));
    }

    /** Olvida los intentos de una clave (por ejemplo, al iniciar sesión correctamente). */
    public synchronized void olvidar(String clave) {
        registros.remove(clave);
    }
}
