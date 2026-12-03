-- V16__usuarios_bloqueados.sql
-- Cuentas bloqueadas desde el panel de administración (por ejemplo, por spam).
-- Una cuenta bloqueada no puede iniciar sesión ni crear reportes, confirmar, escalar
-- ni escribir en la Comunidad. Sus reportes y mensajes se conservan.
--
-- Reglas:
--   * bloqueado_en tiene fecha solo si la cuenta está bloqueada.
--   * Un administrador no puede estar bloqueado (primero hay que quitarle el rol).
-- IMPORTANTE: no edites V1 a V15; los cambios nuevos van siempre en un archivo nuevo.

ALTER TABLE usuarios
    ADD COLUMN bloqueado    BOOLEAN     NOT NULL DEFAULT false,
    ADD COLUMN bloqueado_en TIMESTAMPTZ;

ALTER TABLE usuarios ADD CONSTRAINT usuarios_bloqueo_fecha_check
    CHECK (bloqueado = (bloqueado_en IS NOT NULL));

ALTER TABLE usuarios ADD CONSTRAINT usuarios_admin_no_bloqueado_check
    CHECK (NOT (bloqueado AND rol = 'ADMIN'));
