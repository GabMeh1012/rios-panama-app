-- V8__comunidad_por_rio.sql
-- Comunidad: un canal de conversación por río, más el canal "General"
-- (los mensajes sin río). Usa la tabla comentarios creada en V5.
--
-- Agrega:
--   1. comentarios.oculto: un mensaje se oculta para todos cuando 3 personas
--      distintas lo reportan como inapropiado.
--   2. comentarios.es_ejemplo: marca los mensajes de ejemplo (no se muestra en la app).
--   3. Tabla denuncias_comentario: quién reportó qué mensaje (una vez por persona).
--   4. Un índice para cargar rápido los mensajes de cada canal.
--   5. 16 mensajes de ejemplo escritos por los "vecinos de ejemplo" (creados en V6),
--      para que la Comunidad no empiece vacía.
--
-- Para BORRAR los mensajes de ejemplo más adelante:
--   DELETE FROM comentarios WHERE es_ejemplo = true;
-- (Hazlo ANTES de borrar los vecinos de ejemplo: si se borra primero el usuario,
--  sus mensajes quedan como anónimos y ya no se distinguen por el autor.)
-- IMPORTANTE: no edites V1 a V7; los cambios nuevos van siempre en un archivo nuevo.

-- 1 y 2. Columnas nuevas.
ALTER TABLE comentarios ADD COLUMN oculto     BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE comentarios ADD COLUMN es_ejemplo BOOLEAN NOT NULL DEFAULT false;

-- 3. Denuncias de mensajes ("Reportar mensaje"). La llave doble impide que una
--    misma persona reporte dos veces el mismo mensaje.
CREATE TABLE denuncias_comentario (
    comentario_id BIGINT      NOT NULL REFERENCES comentarios (id) ON DELETE CASCADE,
    usuario_id    BIGINT      NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    creado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (comentario_id, usuario_id)
);
CREATE INDEX idx_denuncias_usuario ON denuncias_comentario (usuario_id);

-- Igual que el resto: RLS activado y sin políticas (solo la API de Spring Boot entra).
ALTER TABLE denuncias_comentario ENABLE ROW LEVEL SECURITY;

-- 4. Mensajes de un canal, del más nuevo al más viejo (la app pide de 30 en 30).
CREATE INDEX idx_comentarios_canal ON comentarios (rio_id, id DESC);

-- 5. Mensajes de ejemplo, del más antiguo al más reciente (así los ids siguen el orden).
INSERT INTO comentarios (usuario_id, rio_id, texto, creado_en, es_ejemplo)
SELECT u.id, r.id, v.texto, now() - v.hace, true
FROM (VALUES
    ('vecino09@ejemplo.invalid', 'Río La Villa',   '¿Alguien más notó espuma en el agua cerca del puente?', interval '74 hours'),
    ('vecino02@ejemplo.invalid', 'Río Juan Díaz',  'Después de la lluvia se acumuló mucha basura en la orilla.', interval '52 hours'),
    ('vecino12@ejemplo.invalid', 'Río La Villa',   'Sí, y el agua se ve más turbia que de costumbre.', interval '50 hours'),
    ('vecino07@ejemplo.invalid', 'Río Matasnillo', 'El agua tiene espuma blanca en la desembocadura.', interval '49 hours'),
    ('vecino11@ejemplo.invalid', 'Río Curundú',    'Hay bolsas de basura atrapadas en la vegetación de la orilla.', interval '47 hours'),
    ('vecino05@ejemplo.invalid', NULL,             '¡Hola a todos! Este canal es para avisos generales: jornadas de limpieza, noticias y dudas sobre la app.', interval '30 hours'),
    ('vecino06@ejemplo.invalid', 'Río Juan Díaz',  '¿Saben si hay alguna jornada de limpieza programada?', interval '27 hours'),
    ('vecino04@ejemplo.invalid', 'Río Matasnillo', '¿Ya limpiaron la desembocadura? Ayer seguía igual.', interval '26 hours'),
    ('vecino07@ejemplo.invalid', 'Río Pacora',     'Esta tarde el agua bajaba color café cerca del puente.', interval '22 hours'),
    ('vecino09@ejemplo.invalid', 'Río Curundú',    'Reporté aguas oscuras y mal olor cerca del puente peatonal.', interval '21 hours'),
    ('vecino01@ejemplo.invalid', 'Río Pacora',     'Lo reporté desde la app con foto. Ya van varios reportes esta semana.', interval '19 hours'),
    ('vecino08@ejemplo.invalid', NULL,             '¿Alguien sabe cómo se reporta un punto que no aparece en el mapa?', interval '5 hours'),
    ('vecino02@ejemplo.invalid', 'Río Juan Díaz',  'Ya bajó un poco la basura visible cerca del puente.', interval '3 hours'),
    ('vecino03@ejemplo.invalid', 'Río Pacora',     'Hoy hay un olor fuerte cerca de la orilla. ¿Alguien más pasó por ahí?', interval '2 hours'),
    ('vecino05@ejemplo.invalid', NULL,             'Propongo organizar una jornada de limpieza el próximo mes. ¿Quién se apunta?', interval '90 minutes'),
    ('vecino10@ejemplo.invalid', 'Río Pacora',     'Yo también lo noté. Le di "Yo también" al reporte.', interval '1 hour')
) AS v (correo, rio, texto, hace)
JOIN usuarios u ON u.correo = v.correo AND u.es_ejemplo
LEFT JOIN rios r ON r.nombre = v.rio
ORDER BY v.hace DESC;

-- Comprobación: si falta algún vecino o río, la migración se cancela completa.
DO $$
DECLARE
    n INT;
    sin_rio_esperado INT;
BEGIN
    SELECT count(*) INTO n FROM comentarios WHERE es_ejemplo;
    SELECT count(*) INTO sin_rio_esperado FROM comentarios WHERE es_ejemplo AND rio_id IS NULL;
    IF n <> 16 OR sin_rio_esperado <> 3 THEN
        RAISE EXCEPTION 'V8: mensajes de ejemplo incompletos (% de 16; % de 3 en General)', n, sin_rio_esperado;
    END IF;
END $$;
