-- V17__fuente_rios.sql
-- Fuente de la información general de cada río (cuenca, superficie, longitud, vertiente
-- y uso principal), para mostrarla en la ficha del panel de administración.
-- Son los mismos textos que usa la app ciudadana (src/data/riosInfo.js).
--
-- * Río Curundú y Río Abajo: Alcaldía de Panamá (ver V11 y V13).
-- * Los demás: tabla de cuencas hidrográficas de ETESA (ver V4).
-- Un río nuevo sin fuente queda con el valor vacío (NULL).
-- IMPORTANTE: no edites V1 a V16; los cambios nuevos van siempre en un archivo nuevo.

ALTER TABLE rios ADD COLUMN fuente VARCHAR(200);

UPDATE rios SET fuente = CASE nombre
    WHEN 'Río Curundú' THEN 'Alcaldía de Panamá, Plan Estratégico Distrital (2021) · Universidad de Panamá, revista REICIT'
    WHEN 'Río Abajo'   THEN 'Alcaldía de Panamá, Plan Estratégico Distrital (2021)'
    ELSE 'ETESA · cuencas hidrográficas de Panamá'
END
WHERE cuenca IS NOT NULL;
