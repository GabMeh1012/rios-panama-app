-- V2__mas_rios.sql
-- Agrega los ríos de riosConocidos (seedReports.js) que no estaban en V1.
-- Ubicación en el proyecto Spring: src/main/resources/db/migration/
-- IMPORTANTE: no edites V1__esquema_inicial.sql; los cambios nuevos van siempre en un archivo nuevo.

INSERT INTO rios (nombre, provincia, corregimiento) VALUES
    ('Río Chagres',        'Colón',        'Nuevo Chagres'),
    ('Río Tuira',          'Darién',       'Yaviza'),
    ('Río Bayano',         'Panamá Este',  'Chepo'),
    ('Río Santa María',    'Coclé',        'Antón'),
    ('Río Chiriquí Viejo', 'Chiriquí',     'Bugaba'),
    ('Río Changuinola',    'Bocas del Toro', 'Changuinola')
ON CONFLICT (nombre) DO NOTHING;
