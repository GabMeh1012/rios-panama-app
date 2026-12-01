-- V7__asignar_reporte_curundu.sql
-- El reporte real #3 (20 nov 2026, "aguas oscuras y fuerte mal olor") se guardó
-- como "Punto sin identificar" porque, en ese momento, el río estaba escrito
-- "Rio Curundú" (sin tilde) y no coincidía con el nombre que envía la app.
-- Su ubicación (9.016185, -79.539006) cae sobre el cauce del Río Curundú
-- (a menos de 0.0001° del trazo de OpenStreetMap), así que se le asigna ese río.
--
-- Las condiciones de lat/lng y "rio_id IS NULL" evitan tocar otro reporte por error:
-- si el reporte no está exactamente así (por ejemplo, en una base nueva), no cambia nada.
-- IMPORTANTE: no edites V1 a V6; los cambios nuevos van siempre en un archivo nuevo.

UPDATE reportes
SET rio_id = (SELECT id FROM rios WHERE nombre = 'Río Curundú')
WHERE id = 3
  AND rio_id IS NULL
  AND lat = 9.016185
  AND lng = -79.539006;
