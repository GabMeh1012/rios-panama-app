-- V11__datos_rio_curundu.sql
-- Completa los datos del Río Curundú.
--
-- * corregimiento: decía "Distrito de Panamá", que es un distrito. Curundú es uno de
--   los corregimientos de ese distrito (Ley 1 de 1982, art. 74, reformado por la ley
--   publicada en la Gaceta Oficial 28291-A de 1 de junio de 2017). Es una referencia:
--   el río también pasa por otros corregimientos.
-- * cuenca, superficie, longitud y vertiente: Alcaldía de Panamá, Plan Estratégico
--   Distrital, Anexo 1, Tomo 1 - Anexos (marzo de 2021), tablas 1 y 25, microcuenca 25.
--   https://plandistrital2.mupa.gob.pa/wp-content/uploads/2021/03/3-ANEXO-1-TOMO-1-Anexos-PED-marzo-2021.pdf
--   La superficie es la de su microcuenca, no la de toda la cuenca 142 (383 km²).
-- * uso_principal: resumen del mismo documento (tramo canalizado y desembocadura) y de
--   Universidad de Panamá, REICIT, pp. 161-172 (recibe descargas pluviales urbanas).
-- IMPORTANTE: no edites V1 a V10; los cambios nuevos van siempre en un archivo nuevo.

UPDATE rios SET
    corregimiento = 'Curundú',
    cuenca        = 'N.º 142 · Ríos entre el Caimito y el Juan Díaz (microcuenca del Río Curundú)',
    superficie    = '13.67 km² (microcuenca)',
    longitud      = '9.13 km',
    vertiente     = 'Pacífico',
    uso_principal = 'Recibe el drenaje pluvial urbano de la ciudad de Panamá; su parte final está canalizada y desemboca cerca del puerto de Balboa'
WHERE nombre = 'Río Curundú';

COMMENT ON COLUMN rios.cuenca IS
    'Fuente: ETESA, cuencas hidrográficas de Panamá. Río Curundú: Alcaldía de Panamá, Plan Estratégico Distrital (2021)';
