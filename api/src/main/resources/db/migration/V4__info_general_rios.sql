-- V4__info_general_rios.sql
-- Pasa a la base de datos la información de cada río que hasta ahora vivía
-- solo en la app de React:
--   * lat / lng: punto de referencia del río (riosConocidos en seedReports.js).
--     La app lo usa para reconocer el río más cercano al pin del reporte.
--   * cuenca, superficie, longitud, vertiente, uso_principal: "Información
--     general" del detalle del río (riosInfo.js). Fuente: tabla de cuencas
--     hidrográficas de ETESA; el uso principal resume MiAmbiente, IDAAN, ACP y prensa.
-- Todas las columnas nuevas aceptan vacío (NULL): un río puede agregarse sin
-- tener todavía estos datos (por ejemplo, el Río Curundú no tiene ficha de ETESA).
-- IMPORTANTE: no edites V1, V2 ni V3; los cambios nuevos van siempre en un archivo nuevo.

ALTER TABLE rios
    ADD COLUMN lat           NUMERIC(9, 6) CHECK (lat BETWEEN -90 AND 90),
    ADD COLUMN lng           NUMERIC(9, 6) CHECK (lng BETWEEN -180 AND 180),
    ADD COLUMN cuenca        VARCHAR(150),
    ADD COLUMN superficie    VARCHAR(30),
    ADD COLUMN longitud      VARCHAR(30),
    ADD COLUMN vertiente     VARCHAR(30),
    ADD COLUMN uso_principal TEXT;

-- Fuente de la información general, para mostrarla en la app.
COMMENT ON COLUMN rios.cuenca IS 'Fuente: ETESA, cuencas hidrográficas de Panamá';

-- Datos copiados tal cual de seedReports.js (riosConocidos) y riosInfo.js.
UPDATE rios AS r SET
    lat           = v.lat,
    lng           = v.lng,
    cuenca        = v.cuenca,
    superficie    = v.superficie,
    longitud      = v.longitud,
    vertiente     = v.vertiente,
    uso_principal = v.uso_principal
FROM (VALUES
    ('Río Pacora', 9.0865, -79.2725,
        'N.º 146 · Río Pacora', '388 km²', '48 km', 'Pacífico',
        'Agua potable para Panamá Este (toma del IDAAN y acueductos rurales) y uso agropecuario'),
    ('Río La Villa', 7.7333, -80.55,
        'N.º 128 · Río La Villa', '1,284 km²', '117 km', 'Pacífico',
        'Agua potable para Chitré y Los Santos, y riego agropecuario en Azuero'),
    ('Río Juan Díaz', 9.0295, -79.4685,
        'N.º 144 · Río Juan Díaz y ríos entre el Juan Díaz y el Pacora', '322 km²', '22.5 km', 'Pacífico',
        'Drenaje pluvial y urbano del este de la ciudad de Panamá; desemboca en la bahía de Panamá'),
    ('Río Matasnillo', 8.9824, -79.5199,
        'N.º 142 · Río Matasnillo y ríos entre el Caimito y el Juan Díaz', '383 km²', '6 km', 'Pacífico',
        'Drenaje pluvial urbano de la ciudad de Panamá; desemboca en la bahía entre Marbella y Punta Paitilla'),
    ('Río Chagres', 9.22, -79.85,
        'N.º 115 · Río Chagres', '3,338 km²', '125 km', 'Atlántico (Caribe)',
        'Alimenta los lagos Alajuela y Gatún: operación del Canal y agua potable de Panamá y Colón'),
    ('Río Tuira', 8.05, -77.7,
        'N.º 156 · Río Tuira', '3,017 km²', '127 km', 'Pacífico',
        'Navegación y pesca de las comunidades de Darién; desemboca en el golfo de San Miguel'),
    ('Río Bayano', 9.1, -78.9,
        'N.º 148 · Río Bayano', '4,984 km²', '215 km', 'Pacífico',
        'Generación hidroeléctrica (embalse del lago Bayano) y pesca'),
    ('Río Santa María', 8.4, -80.5,
        'N.º 132 · Río Santa María', '3,326 km²', '168 km', 'Pacífico',
        'Riego agrícola y agua potable en Veraguas, Coclé y Herrera'),
    ('Río Chiriquí Viejo', 8.55, -82.75,
        'N.º 102 · Río Chiriquí Viejo', '1,376 km²', '161 km', 'Pacífico',
        'Generación hidroeléctrica y agricultura en las tierras altas de Chiriquí'),
    ('Río Changuinola', 9.35, -82.45,
        'N.º 91 · Río Changuinola', '3,202 km²', '110 km', 'Atlántico (Caribe)',
        'Generación hidroeléctrica (central Changuinola I) en Bocas del Toro')
) AS v (nombre, lat, lng, cuenca, superficie, longitud, vertiente, uso_principal)
WHERE r.nombre = v.nombre;

-- Río Curundú: solo su punto de referencia (la mitad de su cauce en riosTrazos.json,
-- igual que calcula la app). No tiene ficha en la tabla de ETESA, así que la
-- información general queda vacía y la app mostrará el aviso de "sin datos".
UPDATE rios SET lat = 8.96485, lng = -79.57109
WHERE nombre = 'Río Curundú';
