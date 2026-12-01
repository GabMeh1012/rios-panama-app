-- V6__reportes_ejemplo.sql
-- GENERADO AUTOMÁTICAMENTE por scripts/generar-v6-ejemplos.mjs (app "rios-panama-app 2.0").
-- No lo edites a mano. Una vez aplicado, no se modifica: los cambios van en V7, V8...
--
-- Carga los 98 reportes de ejemplo que la app generaba en el navegador, para que
-- el mapa, las alertas de foco crítico y las tendencias no empiecen vacíos.
-- Son datos ILUSTRATIVOS (generados con una fórmula), no reportes de vecinos reales:
-- quedan marcados con es_ejemplo = true. La app no muestra esa marca.
--
-- Reportes por río:
--   Río Pacora: 20
--   Río La Villa: 16
--   Río Matasnillo: 12
--   Río Chagres: 6
--   Río Curundú: 8
--   Río Juan Díaz: 14
--   Río Chiriquí Viejo: 5
--   Río Tuira: 3
--   Río Santa María: 6
--   Río Bayano: 4
--   Río Changuinola: 4
--
-- Para BORRAR todos los datos de ejemplo más adelante (reportes, sus tipos, marcas y
-- confirmaciones, y los vecinos de ejemplo):
--   DELETE FROM reportes WHERE es_ejemplo = true;
--   DELETE FROM usuarios WHERE es_ejemplo = true;
--
-- Para "rejuvenecer" las fechas de los ejemplos (que el más reciente quede en hoy),
-- sin tocar los reportes reales:
--   UPDATE reportes SET creado_en = creado_en + (now() - (SELECT max(creado_en) FROM reportes WHERE es_ejemplo))
--   WHERE es_ejemplo = true;

-- 1. Marca para distinguir los datos de ejemplo de los reales.
ALTER TABLE usuarios ADD COLUMN es_ejemplo BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE reportes ADD COLUMN es_ejemplo BOOLEAN NOT NULL DEFAULT false;

-- 2. Vecinos de ejemplo (solo para las confirmaciones "Yo también").
--    No pueden iniciar sesión: su clave_hash no es un hash válido.
--    El dominio .invalid está reservado y nunca corresponde a un correo real.
INSERT INTO usuarios (nombre, correo, clave_hash, rol, es_ejemplo) VALUES
    ('Vecino de ejemplo 01', 'vecino01@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 02', 'vecino02@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 03', 'vecino03@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 04', 'vecino04@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 05', 'vecino05@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 06', 'vecino06@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 07', 'vecino07@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 08', 'vecino08@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 09', 'vecino09@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 10', 'vecino10@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 11', 'vecino11@ejemplo.invalid', '!', 'CIUDADANO', true),
    ('Vecino de ejemplo 12', 'vecino12@ejemplo.invalid', '!', 'CIUDADANO', true);

-- 3. Reportes de ejemplo, cada uno con su tipo, su marca (si tiene) y sus confirmaciones.

-- 1/98 · Río Pacora · 2026-11-27 (hace 0 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.066470, -79.286080, 'critico', 'enviado a autoridad',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 0) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 8) u;


-- 2/98 · Río Pacora · 2026-11-27 (hace 0 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.233480, -79.245500, 'leve', 'enviado a autoridad',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 0) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 2) u;


-- 3/98 · Río La Villa · 2026-11-27 (hace 0 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.917780, -80.512410, 'critico', 'nuevo',
           'Vertido con olor químico y coloración inusual del agua.', (((now() AT TIME ZONE 'America/Panama')::date - 0) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Contaminación industrial'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 9) u;


-- 4/98 · Río Matasnillo · 2026-11-27 (hace 0 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.993360, -79.518590, 'leve', 'nuevo',
           'Mal olor constante, más intenso al mediodía.', (((now() AT TIME ZONE 'America/Panama')::date - 0) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Mal olor'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 5/98 · Río Chagres · 2026-11-27 (hace 0 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.220440, -79.540070, 'moderado', 'nuevo',
           'Envases plásticos varados en la orilla tras la lluvia.', (((now() AT TIME ZONE 'America/Panama')::date - 0) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chagres'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 6/98 · Río Curundú · 2026-11-26 (hace 1 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.976220, -79.540310, 'leve', 'nuevo',
           'Residuos de aceite llegando por un drenaje pluvial.', (((now() AT TIME ZONE 'America/Panama')::date - 1) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aceites e hidrocarburos'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 2) u;


-- 7/98 · Río Pacora · 2026-11-25 (hace 2 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.138810, -79.259010, 'leve', 'enviado a autoridad',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 2) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 1) u;


-- 8/98 · Río La Villa · 2026-11-24 (hace 3 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.773760, -80.581560, 'leve', 'nuevo',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 3) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 9/98 · Río Pacora · 2026-11-22 (hace 5 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.146260, -79.255400, 'critico', 'enviado a autoridad',
           'Agua con color oscuro cerca de la toma del IDAAN. Comunidad reporta afluentes Utivé, Indio y San Miguel contaminados por porquerizas y basura.', (((now() AT TIME ZONE 'America/Panama')::date - 5) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 8) u;


-- 10/98 · Río Chagres · 2026-11-22 (hace 5 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.297360, -79.974050, 'moderado', 'nuevo',
           'Agua oscura con espuma y olor fuerte en este tramo.', (((now() AT TIME ZONE 'America/Panama')::date - 5) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chagres'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 11/98 · Río Matasnillo · 2026-11-20 (hace 7 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.997260, -79.518870, 'moderado', 'enviado a autoridad',
           'Agua oscura con espuma y olor fuerte en este tramo.', (((now() AT TIME ZONE 'America/Panama')::date - 7) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 12/98 · Río Curundú · 2026-11-20 (hace 7 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.996510, -79.540140, 'leve', 'nuevo',
           'Mal olor constante, más intenso al mediodía.', (((now() AT TIME ZONE 'America/Panama')::date - 7) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Mal olor'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 13/98 · Río La Villa · 2026-11-19 (hace 8 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.993010, -80.401820, 'critico', 'nuevo',
           'Metales pesados y vinaza afectando la potabilización. Idaan suspendió plantas potabilizadoras en la zona.', (((now() AT TIME ZONE 'America/Panama')::date - 8) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Contaminación industrial'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 9) u;


-- 14/98 · Río La Villa · 2026-11-19 (hace 8 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.841120, -80.578950, 'moderado', 'nuevo',
           'Agua oscura con espuma y olor fuerte en este tramo.', (((now() AT TIME ZONE 'America/Panama')::date - 8) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 15/98 · Río La Villa · 2026-11-19 (hace 8 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.987750, -80.395700, 'critico', 'enviado a autoridad',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 8) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 9) u;


-- 16/98 · Río Juan Díaz · 2026-11-19 (hace 8 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.176640, -79.465360, 'critico', 'nuevo',
           'Escombros de una obra cercana obstruyen parte del cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 8) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Escombros de construcción'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 17/98 · Río Chiriquí Viejo · 2026-11-19 (hace 8 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.699480, -82.833250, 'moderado', 'enviado a autoridad',
           'Erosión de la orilla; el agua baja de color chocolate.', (((now() AT TIME ZONE 'America/Panama')::date - 8) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chiriquí Viejo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 18/98 · Río Chiriquí Viejo · 2026-11-17 (hace 10 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.786550, -82.787110, 'moderado', 'nuevo',
           'Escorrentía de un cultivo cercano llega directo al río.', (((now() AT TIME ZONE 'America/Panama')::date - 10) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chiriquí Viejo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 19/98 · Río Pacora · 2026-11-16 (hace 11 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.249380, -79.249280, 'moderado', 'enviado a autoridad',
           'Sedimento cubriendo el fondo del río por movimiento de tierra cercano.', (((now() AT TIME ZONE 'America/Panama')::date - 11) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 20/98 · Río Pacora · 2026-11-16 (hace 11 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.074880, -79.287670, 'moderado', 'enviado a autoridad',
           'Bolsas de basura acumuladas en la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 11) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 21/98 · Río Matasnillo · 2026-11-16 (hace 11 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.000910, -79.518220, 'moderado', 'nuevo',
           'Vertedero improvisado a un costado del río.', (((now() AT TIME ZONE 'America/Panama')::date - 11) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 22/98 · Río Juan Díaz · 2026-11-14 (hace 13 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.092400, -79.460320, 'moderado', 'enviado a autoridad',
           'Acumulación de desechos sólidos flotantes en el cauce urbano, cerca de la desembocadura.', (((now() AT TIME ZONE 'America/Panama')::date - 13) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 23/98 · Río Juan Díaz · 2026-11-14 (hace 13 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.136090, -79.460080, 'moderado', 'enviado a autoridad',
           'Restos de concreto y caliche arrojados a la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 13) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Escombros de construcción'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 24/98 · Río Tuira · 2026-11-14 (hace 13 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.725360, -77.543480, 'leve', 'nuevo',
           'Vertedero improvisado a un costado del río.', (((now() AT TIME ZONE 'America/Panama')::date - 13) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Tuira'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 2) u;


-- 25/98 · Río Pacora · 2026-11-13 (hace 14 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.134260, -79.259460, 'critico', 'nuevo',
           'Erosión de la orilla; el agua baja de color chocolate.', (((now() AT TIME ZONE 'America/Panama')::date - 14) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 26/98 · Río Juan Díaz · 2026-11-13 (hace 14 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.055630, -79.440420, 'moderado', 'enviado a autoridad',
           'Botellas y envases plásticos flotando en el cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 14) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 27/98 · Río Curundú · 2026-11-13 (hace 14 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.966880, -79.563520, 'critico', 'enviado a autoridad',
           'Vertedero improvisado a un costado del río.', (((now() AT TIME ZONE 'America/Panama')::date - 14) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 28/98 · Río La Villa · 2026-11-11 (hace 16 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.675570, -80.687910, 'moderado', 'enviado a autoridad',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 16) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 29/98 · Río La Villa · 2026-11-10 (hace 17 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.660000, -80.630520, 'critico', 'nuevo',
           'Mal olor constante, más intenso al mediodía.', (((now() AT TIME ZONE 'America/Panama')::date - 17) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Mal olor'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 30/98 · Río Santa María · 2026-11-09 (hace 18 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.140740, -80.586670, 'moderado', 'enviado a autoridad',
           'Sedimento cubriendo el fondo del río por movimiento de tierra cercano.', (((now() AT TIME ZONE 'America/Panama')::date - 18) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Santa María'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 31/98 · Río Juan Díaz · 2026-11-08 (hace 19 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.141790, -79.462930, 'critico', 'enviado a autoridad',
           'Restos de concreto y caliche arrojados a la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 19) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Escombros de construcción'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 8) u;


-- 32/98 · Río Pacora · 2026-11-05 (hace 22 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.177850, -79.251110, 'critico', 'enviado a autoridad',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 22) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 9) u;


-- 33/98 · Río Matasnillo · 2026-11-05 (hace 22 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.017940, -79.517030, 'moderado', 'nuevo',
           'Descargas de aguas residuales urbanas en la subcuenca de Betania.', (((now() AT TIME ZONE 'America/Panama')::date - 22) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 34/98 · Río Santa María · 2026-11-05 (hace 22 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.244300, -81.059490, 'leve', 'enviado a autoridad',
           'Envases de agroquímicos tirados cerca de la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 22) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Santa María'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 1) u;


-- 35/98 · Río Pacora · 2026-11-02 (hace 25 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.096070, -79.274380, 'critico', 'nuevo',
           'Agua oscura con espuma y olor fuerte en este tramo.', (((now() AT TIME ZONE 'America/Panama')::date - 25) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 9) u;


-- 36/98 · Río Juan Díaz · 2026-11-02 (hace 25 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.070410, -79.440410, 'moderado', 'enviado a autoridad',
           'Botellas y envases plásticos flotando en el cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 25) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 37/98 · Río Matasnillo · 2026-11-02 (hace 25 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.016470, -79.516500, 'critico', 'nuevo',
           'Agua turbia por tierra removida aguas arriba.', (((now() AT TIME ZONE 'America/Panama')::date - 25) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 38/98 · Río Bayano · 2026-11-01 (hace 26 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.202580, -78.916090, 'leve', 'nuevo',
           'Envases de agroquímicos tirados cerca de la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 26) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Bayano'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 39/98 · Río Pacora · 2026-10-31 (hace 27 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.255110, -79.282680, 'moderado', 'nuevo',
           'Agua turbia por tierra removida aguas arriba.', (((now() AT TIME ZONE 'America/Panama')::date - 27) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 40/98 · Río Pacora · 2026-10-30 (hace 28 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.053330, -79.296810, 'critico', 'nuevo',
           'Olor fuerte y persistente reportado por vecinos.', (((now() AT TIME ZONE 'America/Panama')::date - 28) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Mal olor'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 41/98 · Río Changuinola · 2026-10-30 (hace 28 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.286220, -82.540450, 'moderado', 'enviado a autoridad',
           'Desechos domésticos arrastrados por la corriente tras la lluvia.', (((now() AT TIME ZONE 'America/Panama')::date - 28) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Changuinola'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 42/98 · Río Pacora · 2026-10-26 (hace 32 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.118620, -79.270700, 'moderado', 'atendido',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 32) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 43/98 · Río Juan Díaz · 2026-10-26 (hace 32 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.102070, -79.458930, 'critico', 'atendido',
           'Residuos de aceite llegando por un drenaje pluvial.', (((now() AT TIME ZONE 'America/Panama')::date - 32) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aceites e hidrocarburos'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 44/98 · Río La Villa · 2026-10-24 (hace 34 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.668380, -80.728300, 'leve', 'enviado a autoridad',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 34) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 45/98 · Río Juan Díaz · 2026-10-24 (hace 34 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.107880, -79.462890, 'moderado', 'atendido',
           'Envases plásticos varados en la orilla tras la lluvia.', (((now() AT TIME ZONE 'America/Panama')::date - 34) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Grupo Rey')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 46/98 · Río Chagres · 2026-10-21 (hace 37 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.284310, -79.460410, 'leve', 'atendido',
           'Botellas y envases plásticos flotando en el cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 37) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chagres'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 47/98 · Río Santa María · 2026-10-20 (hace 38 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.139450, -80.693800, 'leve', 'atendido',
           'Envases de agroquímicos tirados cerca de la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 38) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Santa María'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 1) u;


-- 48/98 · Río La Villa · 2026-10-19 (hace 39 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.675850, -80.596740, 'moderado', 'atendido',
           'Mal olor constante, más intenso al mediodía.', (((now() AT TIME ZONE 'America/Panama')::date - 39) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Mal olor'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 49/98 · Río Pacora · 2026-10-18 (hace 40 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.176570, -79.254100, 'moderado', 'atendido',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 40) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 50/98 · Río La Villa · 2026-10-13 (hace 45 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.681640, -80.593040, 'moderado', 'atendido',
           'Espuma y olor a químico tras una fumigación en la zona.', (((now() AT TIME ZONE 'America/Panama')::date - 45) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 51/98 · Río Chiriquí Viejo · 2026-10-10 (hace 48 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.688740, -82.827320, 'leve', 'atendido',
           'Espuma y olor a químico tras una fumigación en la zona.', (((now() AT TIME ZONE 'America/Panama')::date - 48) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chiriquí Viejo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 52/98 · Río Curundú · 2026-10-09 (hace 49 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.972150, -79.544800, 'moderado', 'atendido',
           'Olor fuerte y persistente reportado por vecinos.', (((now() AT TIME ZONE 'America/Panama')::date - 49) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Mal olor'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 53/98 · Río Juan Díaz · 2026-10-07 (hace 51 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.091210, -79.458190, 'critico', 'atendido',
           'Escombros de una obra cercana obstruyen parte del cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 51) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Escombros de construcción'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 54/98 · Río Santa María · 2026-10-05 (hace 53 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.182170, -80.770900, 'moderado', 'atendido',
           'Sedimento cubriendo el fondo del río por movimiento de tierra cercano.', (((now() AT TIME ZONE 'America/Panama')::date - 53) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Santa María'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 55/98 · Río Pacora · 2026-10-04 (hace 54 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.175230, -79.255880, 'moderado', 'atendido',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 54) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 56/98 · Río Curundú · 2026-10-04 (hace 54 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.005790, -79.540730, 'critico', 'atendido',
           'Envases plásticos varados en la orilla tras la lluvia.', (((now() AT TIME ZONE 'America/Panama')::date - 54) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 9) u;


-- 57/98 · Río Matasnillo · 2026-10-01 (hace 57 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.986800, -79.512780, 'critico', 'atendido',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 57) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 8) u;


-- 58/98 · Río Matasnillo · 2026-10-01 (hace 57 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.987320, -79.513290, 'moderado', 'enviado a autoridad',
           'Agua oscura con espuma y olor fuerte en este tramo.', (((now() AT TIME ZONE 'America/Panama')::date - 57) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 59/98 · Río Pacora · 2026-09-30 (hace 58 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.067540, -79.290510, 'leve', 'atendido',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 58) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 60/98 · Río La Villa · 2026-09-29 (hace 59 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.670790, -80.680550, 'critico', 'atendido',
           'Escorrentía de un cultivo cercano llega directo al río.', (((now() AT TIME ZONE 'America/Panama')::date - 59) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 61/98 · Río Tuira · 2026-09-29 (hace 59 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.116900, -77.649330, 'leve', 'atendido',
           'Bolsas de basura acumuladas en la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 59) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Tuira'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 62/98 · Río Tuira · 2026-09-29 (hace 59 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.089980, -77.763680, 'leve', 'enviado a autoridad',
           'Residuos de aceite llegando por un drenaje pluvial.', (((now() AT TIME ZONE 'America/Panama')::date - 59) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Tuira'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aceites e hidrocarburos'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 63/98 · Río Juan Díaz · 2026-09-27 (hace 61 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.044490, -79.451890, 'moderado', 'atendido',
           'Residuos de aceite llegando por un drenaje pluvial.', (((now() AT TIME ZONE 'America/Panama')::date - 61) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aceites e hidrocarburos'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 64/98 · Río Pacora · 2026-09-26 (hace 62 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.118090, -79.274020, 'moderado', 'atendido',
           'Agua turbia por tierra removida aguas arriba.', (((now() AT TIME ZONE 'America/Panama')::date - 62) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 65/98 · Río Chagres · 2026-09-25 (hace 63 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.225680, -79.605170, 'critico', 'atendido',
           'Agua oscura con espuma y olor fuerte en este tramo.', (((now() AT TIME ZONE 'America/Panama')::date - 63) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chagres'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 8) u;


-- 66/98 · Río La Villa · 2026-09-24 (hace 64 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.960630, -80.398690, 'critico', 'atendido',
           'Descarga de una instalación cercana; el agua cambia de color en este punto.', (((now() AT TIME ZONE 'America/Panama')::date - 64) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Contaminación industrial'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 67/98 · Río Matasnillo · 2026-09-24 (hace 64 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.019640, -79.519680, 'critico', 'atendido',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 64) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 68/98 · Río La Villa · 2026-09-22 (hace 66 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.816600, -80.581410, 'moderado', 'enviado a autoridad',
           'Vertido con olor químico y coloración inusual del agua.', (((now() AT TIME ZONE 'America/Panama')::date - 66) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Contaminación industrial'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 69/98 · Río Matasnillo · 2026-09-20 (hace 68 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.020790, -79.525920, 'moderado', 'atendido',
           'Vertedero improvisado a un costado del río.', (((now() AT TIME ZONE 'America/Panama')::date - 68) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 70/98 · Río Bayano · 2026-09-19 (hace 69 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.209560, -78.959340, 'moderado', 'atendido',
           'Vertedero improvisado a un costado del río.', (((now() AT TIME ZONE 'America/Panama')::date - 69) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Bayano'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Coca-Cola')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 71/98 · Río Pacora · 2026-09-17 (hace 71 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.067540, -79.290510, 'critico', 'atendido',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 71) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 72/98 · Río Juan Díaz · 2026-09-16 (hace 72 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.044490, -79.451890, 'moderado', 'enviado a autoridad',
           'Envases plásticos varados en la orilla tras la lluvia.', (((now() AT TIME ZONE 'America/Panama')::date - 72) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Pepsi')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 73/98 · Río Matasnillo · 2026-09-12 (hace 76 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.997260, -79.518870, 'leve', 'atendido',
           'Agua turbia por tierra removida aguas arriba.', (((now() AT TIME ZONE 'America/Panama')::date - 76) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Sedimentos / tierra removida'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 74/98 · Río La Villa · 2026-09-07 (hace 81 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.993710, -80.394950, 'moderado', 'enviado a autoridad',
           'Residuos líquidos con espuma densa saliendo de una tubería.', (((now() AT TIME ZONE 'America/Panama')::date - 81) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Contaminación industrial'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 75/98 · Río Chiriquí Viejo · 2026-09-06 (hace 82 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.825400, -82.615420, 'critico', 'atendido',
           'Espuma y olor a químico tras una fumigación en la zona.', (((now() AT TIME ZONE 'America/Panama')::date - 82) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chiriquí Viejo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 76/98 · Río Pacora · 2026-09-01 (hace 87 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.221190, -79.254900, 'moderado', 'enviado a autoridad',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 87) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 77/98 · Río Juan Díaz · 2026-08-31 (hace 88 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.028180, -79.441790, 'leve', 'atendido',
           'Residuos de aceite llegando por un drenaje pluvial.', (((now() AT TIME ZONE 'America/Panama')::date - 88) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aceites e hidrocarburos'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 1) u;


-- 78/98 · Río Curundú · 2026-08-31 (hace 88 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.990820, -79.537790, 'moderado', 'atendido',
           'Olor fuerte y persistente reportado por vecinos.', (((now() AT TIME ZONE 'America/Panama')::date - 88) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Mal olor'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 79/98 · Río Pacora · 2026-08-30 (hace 89 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.249380, -79.249280, 'moderado', 'enviado a autoridad',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 89) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 80/98 · Río La Villa · 2026-08-30 (hace 89 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.948350, -80.472530, 'critico', 'atendido',
           'Vertido con olor químico y coloración inusual del agua.', (((now() AT TIME ZONE 'America/Panama')::date - 89) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Contaminación industrial'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 81/98 · Río Curundú · 2026-08-29 (hace 90 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.965830, -79.550800, 'moderado', 'atendido',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 90) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 82/98 · Río Pacora · 2026-08-28 (hace 91 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.026590, -79.286660, 'critico', 'atendido',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 91) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Pacora'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 9) u;


-- 83/98 · Río Chiriquí Viejo · 2026-08-26 (hace 93 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.605290, -82.788500, 'leve', 'atendido',
           'Escorrentía de un cultivo cercano llega directo al río.', (((now() AT TIME ZONE 'America/Panama')::date - 93) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chiriquí Viejo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 1) u;


-- 84/98 · Río Juan Díaz · 2026-08-25 (hace 94 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.100990, -79.461050, 'moderado', 'enviado a autoridad',
           'Bolsas de basura acumuladas en la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 94) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 85/98 · Río Bayano · 2026-08-24 (hace 95 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.210410, -78.960840, 'moderado', 'atendido',
           'Vertedero improvisado a un costado del río.', (((now() AT TIME ZONE 'America/Panama')::date - 95) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Bayano'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Pepsi')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 6) u;


-- 86/98 · Río Changuinola · 2026-08-24 (hace 95 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.194570, -82.480760, 'leve', 'atendido',
           'Bolsas y recipientes de foam atrapados entre la vegetación.', (((now() AT TIME ZONE 'America/Panama')::date - 95) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Changuinola'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Nestlé')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 87/98 · Río Matasnillo · 2026-08-23 (hace 96 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.981360, -79.517730, 'leve', 'enviado a autoridad',
           'Desechos domésticos arrastrados por la corriente tras la lluvia.', (((now() AT TIME ZONE 'America/Panama')::date - 96) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Grupo Rey')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 88/98 · Río Chagres · 2026-08-21 (hace 98 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.145780, -79.675510, 'leve', 'atendido',
           'Descarga de aguas residuales sin tratar directamente al cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 98) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chagres'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 89/98 · Río La Villa · 2026-08-20 (hace 99 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 7.779520, -80.582420, 'moderado', 'atendido',
           'Descarga de una instalación cercana; el agua cambia de color en este punto.', (((now() AT TIME ZONE 'America/Panama')::date - 99) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río La Villa'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Contaminación industrial'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 90/98 · Río Changuinola · 2026-08-18 (hace 101 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.273410, -82.480090, 'leve', 'atendido',
           'Espuma y olor a químico tras una fumigación en la zona.', (((now() AT TIME ZONE 'America/Panama')::date - 101) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Changuinola'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 91/98 · Río Juan Díaz · 2026-08-16 (hace 103 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.158370, -79.463120, 'moderado', 'atendido',
           'Tubería vertiendo aguas servidas al río.', (((now() AT TIME ZONE 'America/Panama')::date - 103) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Juan Díaz'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Aguas negras'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 92/98 · Río Matasnillo · 2026-08-14 (hace 105 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.007040, -79.517440, 'moderado', 'atendido',
           'Bolsas de basura acumuladas en la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 105) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Matasnillo'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 4) u;


-- 93/98 · Río Chagres · 2026-08-12 (hace 107 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.304100, -79.991080, 'leve', 'atendido',
           'Botellas y envases plásticos flotando en el cauce.', (((now() AT TIME ZONE 'America/Panama')::date - 107) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Chagres'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Plásticos de un solo uso'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Pepsi')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 1) u;


-- 94/98 · Río Santa María · 2026-08-12 (hace 107 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.499070, -81.069370, 'moderado', 'atendido',
           'Espuma y olor a químico tras una fumigación en la zona.', (((now() AT TIME ZONE 'America/Panama')::date - 107) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Santa María'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 95/98 · Río Curundú · 2026-08-07 (hace 112 días) · critico
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.965830, -79.550800, 'critico', 'atendido',
           'Desechos domésticos arrastrados por la corriente tras la lluvia.', (((now() AT TIME ZONE 'America/Panama')::date - 112) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Curundú'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
, m AS (
    INSERT INTO reporte_marcas (reporte_id, marca_id)
    SELECT r.id, ma.id FROM r, marcas ma WHERE ma.nombre IN ('Nestlé')
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 10) u;


-- 96/98 · Río Santa María · 2026-08-07 (hace 112 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 8.300510, -81.109050, 'moderado', 'enviado a autoridad',
           'Espuma y olor a químico tras una fumigación en la zona.', (((now() AT TIME ZONE 'America/Panama')::date - 112) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Santa María'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 7) u;


-- 97/98 · Río Bayano · 2026-08-05 (hace 114 días) · moderado
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.140390, -79.045000, 'moderado', 'atendido',
           'Envases de agroquímicos tirados cerca de la orilla.', (((now() AT TIME ZONE 'America/Panama')::date - 114) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Bayano'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Químicos agrícolas'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 3) u;


-- 98/98 · Río Changuinola · 2026-08-04 (hace 115 días) · leve
WITH r AS (
    INSERT INTO reportes (rio_id, lat, lng, severidad, estado, descripcion, creado_en, es_ejemplo)
    SELECT id, 9.437890, -82.461180, 'leve', 'atendido',
           'Vertedero improvisado a un costado del río.', (((now() AT TIME ZONE 'America/Panama')::date - 115) + time '12:00') AT TIME ZONE 'America/Panama', true
    FROM rios WHERE nombre = 'Río Changuinola'
    RETURNING id
)
, t AS (
    INSERT INTO reporte_tipos (reporte_id, tipo_id)
    SELECT r.id, tc.id FROM r, tipos_contaminacion tc WHERE tc.nombre = 'Basura doméstica'
)
INSERT INTO confirmaciones (usuario_id, reporte_id)
SELECT u.id, r.id FROM r
CROSS JOIN (SELECT id FROM usuarios WHERE es_ejemplo ORDER BY id LIMIT 5) u;


-- 4. Comprobación: si algún río, tipo o marca no se encontró, la migración se
--    cancela completa y la base queda como estaba.
DO $$
DECLARE
    n_reportes INT; n_tipos INT; n_marcas INT; n_confirmaciones INT;
BEGIN
    SELECT count(*) INTO n_reportes FROM reportes WHERE es_ejemplo;
    SELECT count(*) INTO n_tipos FROM reporte_tipos rt JOIN reportes r ON r.id = rt.reporte_id WHERE r.es_ejemplo;
    SELECT count(*) INTO n_marcas FROM reporte_marcas rm JOIN reportes r ON r.id = rm.reporte_id WHERE r.es_ejemplo;
    SELECT count(*) INTO n_confirmaciones FROM confirmaciones c JOIN reportes r ON r.id = c.reporte_id WHERE r.es_ejemplo;
    IF n_reportes <> 98 OR n_tipos <> 98 OR n_marcas <> 8 OR n_confirmaciones <> 535 THEN
        RAISE EXCEPTION 'V6: datos incompletos. Reportes %/98, tipos %/98, marcas %/8, confirmaciones %/535',
            n_reportes, n_tipos, n_marcas, n_confirmaciones;
    END IF;
END $$;
