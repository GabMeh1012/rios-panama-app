-- V3__corregir_rio_curundu.sql
-- El Río Curundú se agregó a mano en Supabase (fuera de las migraciones) como
-- "Rio Curundú", sin tilde en "Río". La app de React lo busca como "Río Curundú"
-- y la API exige el nombre exacto, así que los reportes de ese río quedaban
-- como "Punto sin identificar".
-- IMPORTANTE: no edites V1 ni V2; los cambios nuevos van siempre en un archivo nuevo.

-- 1. Corrige el nombre del río que ya existe (conserva su id y sus reportes).
UPDATE rios
SET nombre = 'Río Curundú'
WHERE nombre = 'Rio Curundú';

-- 2. Si la base no tenía el río (por ejemplo, una base nueva creada desde cero),
--    lo agrega. Si ya existe, no hace nada.
INSERT INTO rios (nombre, provincia, corregimiento) VALUES
    ('Río Curundú', 'Ciudad de Panamá', 'Curundú')
ON CONFLICT (nombre) DO NOTHING;
