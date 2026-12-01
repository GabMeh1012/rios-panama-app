-- V10__bucket_fotos.sql
-- Espacio (bucket) de Supabase Storage donde se guardan las fotos de los reportes.
--
-- * Público para LEER: la app muestra las fotos con su enlace (reportes.foto_url),
--   igual que los reportes, que también son públicos.
-- * Nadie sube directamente: solo la API de Spring Boot, con la clave secreta de
--   Supabase (variable SUPABASE_SECRET_KEY). Sin políticas en storage.objects, la
--   clave pública no puede subir, cambiar ni borrar archivos.
-- * Límite de 1 MB por archivo y solo JPEG: la app achica cada foto antes de enviarla
--   (máx. 1280 px, unos 150–300 KB) y la API la vuelve a comprimir antes de guardarla.
--
-- La foto es obligatoria para los reportes NUEVOS (lo exige la API). No se agrega una
-- restricción en la tabla porque los 101 reportes anteriores no tienen foto.
-- IMPORTANTE: no edites V1 a V9; los cambios nuevos van siempre en un archivo nuevo.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('fotos-reportes', 'fotos-reportes', true, 1048576, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
