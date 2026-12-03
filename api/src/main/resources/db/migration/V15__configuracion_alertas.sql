-- V15__configuracion_alertas.sql
-- Regla de la alerta de foco crítico, configurable desde el panel de administración.
-- Hasta ahora estaba fija en el código (3 reportes activos en los últimos 30 días);
-- la API y la app ciudadana la leerán de aquí.
--
-- La tabla tiene una sola fila (id = 1). Los valores iniciales son los de siempre:
--   min_reportes  reportes activos de un mismo río para que sea foco crítico
--   ventana_dias  días hacia atrás que se cuentan (hoy y los N días anteriores, hora de Panamá)
--   campanita     si el panel muestra las alertas en su campanita
-- IMPORTANTE: no edites V1 a V14; los cambios nuevos van siempre en un archivo nuevo.

CREATE TABLE configuracion_alertas (
    id              SMALLINT    PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    min_reportes    INTEGER     NOT NULL DEFAULT 3  CHECK (min_reportes BETWEEN 1 AND 50),
    ventana_dias    INTEGER     NOT NULL DEFAULT 30 CHECK (ventana_dias BETWEEN 1 AND 365),
    campanita       BOOLEAN     NOT NULL DEFAULT true,
    actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_por BIGINT      REFERENCES usuarios (id) ON DELETE SET NULL
);

INSERT INTO configuracion_alertas (id) VALUES (1);

-- Igual que el resto: RLS activado y sin políticas (solo la API de Spring Boot entra).
ALTER TABLE configuracion_alertas ENABLE ROW LEVEL SECURITY;
