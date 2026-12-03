-- V14__estados_revision_rechazado.sql
-- Panel de administración: dos estados nuevos para los reportes y el motivo de rechazo.
--
-- Estados (de V1 y V9 se conservan los tres existentes):
--   nuevo                 recién creado
--   en revisión           (nuevo) el equipo administrador lo está revisando
--   enviado a autoridad   escalado por un ciudadano o por un administrador
--   atendido              resuelto
--   rechazado             (nuevo) no válido; no se muestra al público y exige un motivo
--
-- historial_estados.motivo: por qué se cambió el estado. Obligatorio al rechazar
-- (por ejemplo "Reporte duplicado" o "La foto no corresponde"); opcional en los demás.
-- Los reportes y el historial existentes no cambian.
-- IMPORTANTE: no edites V1 a V13; los cambios nuevos van siempre en un archivo nuevo.

-- 1. Estados permitidos en los reportes.
ALTER TABLE reportes DROP CONSTRAINT reportes_estado_check;
ALTER TABLE reportes ADD CONSTRAINT reportes_estado_check
    CHECK (estado IN ('nuevo', 'en revisión', 'enviado a autoridad', 'atendido', 'rechazado'));

-- 2. Estados permitidos en el historial (la regla "anterior distinto de nuevo" se conserva).
ALTER TABLE historial_estados DROP CONSTRAINT historial_estados_estado_anterior_check;
ALTER TABLE historial_estados ADD CONSTRAINT historial_estados_estado_anterior_check
    CHECK (estado_anterior IN ('nuevo', 'en revisión', 'enviado a autoridad', 'atendido', 'rechazado'));

ALTER TABLE historial_estados DROP CONSTRAINT historial_estados_estado_nuevo_check;
ALTER TABLE historial_estados ADD CONSTRAINT historial_estados_estado_nuevo_check
    CHECK (estado_nuevo IN ('nuevo', 'en revisión', 'enviado a autoridad', 'atendido', 'rechazado'));

-- 3. Motivo del cambio: obligatorio (y no vacío) cuando el reporte se rechaza.
ALTER TABLE historial_estados ADD COLUMN motivo VARCHAR(200);
ALTER TABLE historial_estados ADD CONSTRAINT historial_estados_motivo_rechazo_check
    CHECK (estado_nuevo <> 'rechazado' OR length(btrim(coalesce(motivo, ''))) > 0);

COMMENT ON COLUMN historial_estados.motivo IS
    'Por qué se cambió el estado. Obligatorio al rechazar; lo ve el autor del reporte.';
