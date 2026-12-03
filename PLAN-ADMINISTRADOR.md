# Ríos PTY: plan del panel de administración

**Fecha:** 2 de diciembre de 2026
**Base:** prototipo `rios-pty-admin-prototipo.html` y decisiones del 2 de diciembre
**Estado:** fases 0 a 4 terminadas y probadas; fase 5 (pruebas reales, documentos y GitHub) terminada el 2 de diciembre. El panel está en `/admin.html`.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Dónde vive el panel | Segundo acceso del mismo proyecto React (`/admin.html`), con la misma API y la misma base. Se adapta a celular y computadora |
| Estados | `nuevo`, `en revisión`, `enviado a autoridad`, `atendido` y `rechazado` |
| Activos (cuentan para el foco) | `nuevo`, `en revisión` y `enviado a autoridad`, dentro de la ventana de días |
| Roles | `ADMIN` (uno o más) y `CIUDADANO`. Sin moderador ni solo lectura |
| Regla del foco | Configurable desde el panel y la misma en la app ciudadana |
| Tipos, ríos y zonas | Los de la base de datos |
| Estadísticas | Solo con datos que existen en la base: sin kilos ni cantidad de objetos |
| Reportes de ejemplo | Se tratan como reales |
| Fuera del panel | Moderar la Comunidad, invitar usuarios y avisos por correo |
| Incluidos | Asignar el río a un punto sin identificar, detalle completo del reporte, exportar CSV y bloquear cuentas (versión simple) |

## Respuestas a las preguntas

**¿Qué es el detalle completo del reporte?** Son datos que la base ya guarda y la API ya entrega, pero que el prototipo no muestra:

| Dato | Para qué le sirve al administrador |
|---|---|
| Descripción | Lo que escribió la persona: contexto para decidir |
| Foto | La única prueba visual. Permite rechazar si no muestra un río |
| Coordenadas y mapa con el cauce | Comprobar el lugar y elegir el río correcto en un punto sin identificar |
| Autor | Quién lo envió. Permite ver sus otros reportes y bloquearlo si hace spam |
| Confirmaciones ("Yo también") | Cuántos vecinos lo vieron: ayuda a priorizar |
| Marcas | Envases identificados. Alimentan la estadística por marca |

No cambia la base de datos: solo hay que mostrarlos.

**¿El motivo de rechazo es nuevo?** Sí. Hoy el historial guarda quién cambió el estado, de cuál a cuál y cuándo, pero no por qué.
- **Base de datos:** una columna `motivo` en `historial_estados`, obligatoria al rechazar.
- **App ciudadana:** quien creó el reporte lo ve en "Mis reportes" y en el detalle, por ejemplo "Rechazado: la foto no corresponde". Las demás personas ya no ven ese reporte.

## Orden de trabajo

Cada fase termina con pruebas. Las fases 1 y 2 se activan juntas al reiniciar la API.

### Fase 0. Preparación (30 min)
1. Copia de seguridad de los archivos que cambian y commit en la rama `rios-pty-2.0` antes de empezar.
2. Probar cada migración en la base dentro de una transacción que se deshace.

### Fase 1. Base de datos (½ día)
Migraciones nuevas. No se edita ninguna anterior.

| Migración | Cambio |
|---|---|
| `V14__estados_revision_rechazado.sql` | Permite `en revisión` y `rechazado` en `reportes.estado` y en el historial (reglas `reportes_estado_check`, `historial_estados_estado_anterior_check` y `historial_estados_estado_nuevo_check`). Agrega `historial_estados.motivo` (texto, hasta 200 caracteres), obligatorio cuando el estado nuevo es `rechazado` |
| `V15__configuracion_alertas.sql` | Tabla de una sola fila: `min_reportes` (3), `ventana_dias` (30) y `campanita` (sí). Con límites razonables (1 a 50 reportes, 1 a 365 días) y RLS |
| `V16__usuarios_bloqueados.sql` | `usuarios.bloqueado` (no por defecto) y `bloqueado_en` |
| `V17__fuente_rios.sql` | `rios.fuente`, con la fuente de cada ficha (ETESA o la Alcaldía para Curundú y Río Abajo) |

Los roles no necesitan migración: `ADMIN` ya está permitido.

**Primer administrador:** lo creas tú en el SQL Editor de Supabase, con tu correo. No va en una migración porque el repositorio es público.

### Fase 2. API (1½ - 2 días)

**Seguridad**
- Todo lo de `/api/admin/**` exige `ADMIN`, **comprobado en la base en cada petición**: quitar el rol tiene efecto inmediato.
- Una cuenta bloqueada no puede iniciar sesión, crear reportes, subir fotos, confirmar, escalar ni escribir. Recibe "Tu cuenta está suspendida".
- No se puede quitar el rol al último administrador ni bloquear a un administrador.

**Reglas de estado**

| Quién | Puede |
|---|---|
| Ciudadano | `nuevo` → `enviado a autoridad` (Escalar), como hoy |
| Administrador | Cualquier cambio. Rechazar exige motivo. Reabrir devuelve a `nuevo` |
| En grupo | Solo cambia los reportes donde el cambio tiene sentido (un rechazado no pasa a atendido) e informa cuántos se omitieron |

**Endpoints**

| Endpoint | Para |
|---|---|
| `GET /api/configuracion/alertas` (público) | La regla del foco para ambas apps |
| `PUT /api/admin/configuracion/alertas` | Guardar la regla |
| `GET /api/admin/reportes` | Todos los reportes, incluidos los rechazados, con autor e id |
| `PATCH /api/admin/reportes/{id}/estado` | Cambiar estado, con motivo |
| `POST /api/admin/reportes/estado` | Cambiar varios a la vez |
| `PATCH /api/admin/reportes/{id}/rio` | Asignar o corregir el río |
| `GET /api/admin/reportes.csv` | Exportar con los filtros elegidos |
| `GET /api/admin/estadisticas` | Totales por estado, severidad, tipo, mes y marca, por río o zona |
| `GET /api/admin/usuarios`, `PATCH .../rol`, `PATCH .../bloqueo` | Administradores y cuentas bloqueadas |
| `GET /api/reportes/mios` | Los reportes de quien inició sesión, incluidos los rechazados y su motivo |

**Cambios a lo que ya existe**
- `GET /api/reportes`, focos y "Yo también" excluyen los rechazados.
- El foco usa la regla de la base en vez de 3 y 30 fijos.
- El historial devuelve el motivo. El de un reporte rechazado solo lo ven su autor y los administradores.
- El cambio de estado de la app ciudadana queda solo para Escalar.

**CSV:** id, fecha, río, zona, corregimiento, latitud, longitud, tipos, severidad, estado, confirmaciones, descripción, marcas, foto y nombre del autor. Sin correos. Con tildes legibles en Excel y protegido contra fórmulas (celdas que empiezan con `=`, `+`, `-` o `@`).

### Fase 3. App ciudadana (½ - 1 día)
1. **Estados nuevos:** "En revisión" y "Rechazado" en el detalle y el historial. Con "En revisión", el botón dice "En revisión por el equipo" en vez de Escalar.
2. **Rechazados:** no aparecen en el mapa, las listas, los ríos ni los focos. En "Mis reportes" (que pasa a usar `/api/reportes/mios`) aparecen con su motivo.
3. **Regla del foco desde la API:** "activo", los conteos, la campanita y el cálculo de respaldo usan el mínimo y los días configurados. Los textos dicen "últimos N días". Si la API no responde, se usan 3 y 30.
4. **Quitar "Marcar como atendido (administrador)"** del detalle: esas acciones pasan al panel.
5. **Cuenta bloqueada:** mensaje claro al iniciar sesión o al intentar una acción.

### Fase 4. Panel de administración (3 - 4 días)
Archivos nuevos en `src/admin/`, reutilizando la conexión con la API, fechas, trazos, mapas y pop-ups de la app ciudadana. Sesión guardada aparte, para no mezclarla con la cuenta ciudadana.

| Pantalla | Qué hace |
|---|---|
| **Acceso** | Inicio de sesión real. Rechaza cuentas sin rol `ADMIN`. "Mantener la sesión": guardar o no al cerrar el navegador. Sin "¿Olvidaste tu contraseña?" |
| **Resumen** | Nuevos (48 h), activos, focos críticos y ríos con reportes activos, según la ventana configurada. Mapa real con cauces. Focos y recientes. Filtro por las zonas de la base |
| **Reportes** | Buscar sin tildes, filtrar por los 5 estados y "Sin identificar", ordenar y cambiar varios a la vez |
| **Detalle** | Foto, descripción, coordenadas y mapa, autor (con sus otros reportes), confirmaciones, marcas e historial con motivo. Botones según el estado. En un punto sin identificar, **"Asignar río"** con los ríos ordenados por cercanía |
| **Ríos** | Los ríos de la base. Filtros "Con foco crítico" y "Faltan datos" |
| **Ficha** | Datos: cauce, información y fuente desde la base. Estadísticas: totales, tipos, tendencia por mes y marcas, todo real |
| **Ajustes** | Regla del foco y campanita; administradores (dar o quitar el rol a una cuenta registrada); cuentas bloqueadas (buscar, bloquear y desbloquear); exportar CSV; cerrar sesión |

Se corrigen las fallas de flujo del prototipo: volver a la pantalla de origen, cambios en grupo solo donde aplican, último administrador protegido y "activo" con una sola definición.

En computadora: menú lateral y listas con el detalle al lado. En celular: barra inferior, como el prototipo.

### Fase 5. Pruebas y documentación (1 día)
1. Pruebas en Chrome de ambas apps con la API simulada: cada estado, motivo, grupo, asignar río, regla del foco, bloqueo, CSV, roles y último administrador.
2. Pruebas con la API y la base reales, sin dejar datos de prueba.
3. Actualizar `CAMBIOS.md`, `ANALISIS.md` y el README, y subir a GitHub.

**Lo que harás tú:** crear el primer administrador, reiniciar la API después de las fases 1 y 2, y probar ambas apps.

## Resumen por aplicación

| Aplicación | Cambios |
|---|---|
| **Base de datos** | 2 estados nuevos, motivo de rechazo, regla del foco configurable, cuentas bloqueadas y fuente de cada río (V14 a V17) |
| **API** | Endpoints del panel con rol comprobado en la base, reglas de estado, CSV, estadísticas, bloqueo y "mis reportes"; rechazados fuera de lo público; foco según la regla guardada |
| **App ciudadana** | Estados nuevos, rechazados ocultos (con motivo para su autor), regla del foco desde la API, sin el botón de administrador y aviso de cuenta bloqueada |
| **Panel nuevo** | 7 pantallas del prototipo con datos reales, asignar río, detalle completo, CSV y bloqueo |

**Tiempo total aproximado:** 1 a 1½ semanas.
