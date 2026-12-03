# Ríos PTY 2.0

Monitoreo ciudadano de ríos en Panamá.

- `app/`: app ciudadana (`index.html`) y panel de administración (`admin.html`), en React + Vite
- `api/`: API (Java 21 + Spring Boot, PostgreSQL en Supabase)
- `CAMBIOS.md`: cambios realizados y pendientes
- `ANALISIS.md`: análisis del sistema por riesgo
- `PLAN-ADMINISTRADOR.md`: plan del panel de administración
- `prototipos/rios-pty-admin-prototipo.html`: prototipo interactivo del panel (datos simulados)

## App

1. `cd app`
2. Copiar `.env.example` como `.env`
3. `npm install`
4. `npm run dev`
5. App ciudadana: http://localhost:5173 · Panel de administración: http://localhost:5173/admin.html

El panel solo admite cuentas con el rol `ADMIN`. El primer administrador se asigna en la base de datos
(`update usuarios set rol = 'ADMIN' where correo = ...`); los siguientes, desde el panel (Ajustes).

## API

Necesita Java 21 o superior y estas variables de entorno, que nunca se guardan en el repositorio:
`DB_PASSWORD`, `JWT_SECRET` (mínimo 32 caracteres), `SUPABASE_SECRET_KEY` y `SERVER_PORT=8082`.

1. `cd api`
2. `.\mvnw.cmd spring-boot:run`

Al arrancar, la API aplica las migraciones nuevas en la base. No ejecutar `mvnw test` sin revisar
la configuración: la prueba se conecta a la base real.
