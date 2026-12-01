-- V13__rio_abajo.sql
-- Agrega el Río Abajo, que cruza el distrito de San Miguelito y la ciudad de Panamá.
--
-- * cuenca, superficie, longitud, vertiente y uso: Alcaldía de Panamá, Plan Estratégico
--   Distrital, Anexo 1, Tomo 1 - Anexos (marzo de 2021), tablas 1 y 29, microcuenca 29.
--   La superficie es la de su microcuenca, no la de toda la cuenca 142 (383 km²).
-- * corregimiento: es una referencia; el río cruza varios. lat / lng: un punto de su cauce
--   en ese corregimiento (© colaboradores de OpenStreetMap).
-- * No agrega reportes de ejemplo.
-- IMPORTANTE: no edites V1 a V12; los cambios nuevos van siempre en un archivo nuevo.

INSERT INTO rios (nombre, provincia, corregimiento, lat, lng, cuenca, superficie, longitud, vertiente, uso_principal)
VALUES (
    'Río Abajo', 'Ciudad de Panamá', 'Río Abajo', 9.02154, -79.49999,
    'N.º 142 · Ríos entre el Caimito y el Juan Díaz (microcuenca del Río Abajo)',
    '23.14 km² (microcuenca)', '12.50 km', 'Pacífico',
    'Drena una zona urbanizada casi en su totalidad, entre San Miguelito y la ciudad de Panamá; desemboca en la Bahía de Panamá'
);
