-- V12__corregir_rio_santa_maria.sql
-- El Río Santa María aparecía en Antón (Coclé), distrito que no forma parte de su cuenca.
-- Pasa a Santa María (Herrera), cuyos 5 corregimientos están dentro de ella.
-- Es una referencia: el río recorre Veraguas, Coclé y Herrera.
-- Fuente: MiAmbiente, Diagnóstico pormenorizado de la cuenca del río Santa María (2020), cuadro 44.
--   https://cuencas.miambiente.gob.pa/wp-content/uploads/2020/08/Diagnostico-Permenorizado-de-la-Cuenca-rio-Santa-Maria.pdf
--
-- La provincia se escribe igual que en el Río La Villa: de ese texto depende el filtro "Azuero".
-- El punto de referencia anterior (8.4, -80.5) tampoco estaba sobre el río; el nuevo es un
-- punto de su cauce en riosTrazos.json (© colaboradores de OpenStreetMap).
-- IMPORTANTE: no edites V1 a V11; los cambios nuevos van siempre en un archivo nuevo.

UPDATE rios SET
    provincia     = 'Azuero (Herrera/Los Santos)',
    corregimiento = 'Santa María',
    lat           = 8.13945,
    lng           = -80.6938
WHERE nombre = 'Río Santa María';
