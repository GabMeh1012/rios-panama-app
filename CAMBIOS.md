# Ríos PTY 2.0: cambios y pendientes

**Fecha:** 1 de diciembre de 2026

Este documento reúne lo que ya se hizo, lo que falta por hacer y lo que existe pero hay que cambiar.

El análisis completo del sistema, con cada punto por riesgo, está en `ANALISIS.md`.

- **App:** React, carpeta `rios-panama-app 2.0`
- **API:** Java y Spring Boot, carpeta `rios-panama-api`
- **Base de datos:** PostgreSQL en Supabase, migraciones V1 a V17 (todas aplicadas)
- **Panel de administración:** http://localhost:5173/admin.html (solo cuentas con el rol `ADMIN`)

## Resumen

| Estado | Contenido |
|---|---|
| ✅ Realizado | Foco crítico en el servidor, 7 correcciones y pop-ups propios |
| 🔧 Hay que cambiar | 5 fallas de funcionamiento, datos y configuración |
| 📋 Hay que realizar | Ríos desde la base, reportes duplicados, publicación y otras funciones |
| ⏸️ Para después o fuera del alcance | Panel de administrador, reportes sin conexión y recuperar contraseña por correo |

**Siguiente paso:** completar las pruebas de la sección 1.11.

---

# 1. Cambios realizados

Solo las secciones 1.4, 1.6 y 1.9 cambian la base de datos, con las migraciones V11, V12 y V13.

## 1.1 Foco crítico calculado en el servidor

Un río es foco crítico si tiene 3 o más reportes no atendidos en los últimos 30 días. Antes lo calculaba cada teléfono; ahora lo calcula la API.

- Nuevo endpoint público: `GET /api/rios/focos-criticos`.
- "Punto sin identificar" ya no cuenta como un río.
- Los 30 días se cuentan con la hora de Panamá.
- La lista se actualiza al cargar los reportes, crear uno o cambiar su estado.
- Si la API no responde, la app usa su propio cálculo como respaldo.

**API:** `FocoCriticoResponse.java` (nuevo), `RioRepository.java`, `RioController.java`, `SeguridadConfig.java`
**App:** `api.js`, `useReports.js`, `App.jsx`, `RiosScreen.jsx`, `ComunidadScreen.jsx`, `ChatRioScreen.jsx`

## 1.2 Correcciones

| Problema | Cómo funciona ahora | Archivos |
|---|---|---|
| Sin GPS se asignaba un río falso | Si el GPS falla, no responde o su precisión es peor que 500 m, hay que marcar el punto en el mapa | `NuevoReporteScreen.jsx` |
| Login y registro sin límite de intentos | Login: 3 fallos por correo e IP. Registro: 3 intentos por IP. Después, espera de 15 minutos | `LimiteIntentos.java` (nuevo), `AuthService.java`, `AuthController.java`, `application.properties` |
| No se revisaban las dimensiones de la foto | Se rechazan las de más de 8000 px por lado o 16 megapíxeles, antes de abrirlas | `FotoService.java` |
| Fechas erróneas desde las 7 p. m. | "Hoy", "Ayer", "Esta semana" y la tendencia usan el día de Panamá | `fecha.js`, `useReports.js`, `generarReportes.js` |
| Mensajes de error poco claros | Mensajes en español por campo. Límite de 2000 caracteres en la descripción y 100 en otra marca | `ManejoErrores.java`, `ReporteRequest.java`, `RioRequest.java`, `api.js`, `useReports.js`, `NuevoReporteScreen.jsx` |
| El formulario se perdía al tocar ← | Pregunta antes de salir si hay datos escritos | `App.jsx`, `NuevoReporteScreen.jsx` |
| "Tomar o subir foto" pedía abrir la cámara | Dos botones: "Tomar foto" y "Elegir de la galería" | `NuevoReporteScreen.jsx` |
| Posible pantalla en blanco | El detalle admite una lista sin reportes del río. Si una pantalla falla, aparece un aviso para recargar | `DetalleScreen.jsx`, `LimiteError.jsx` (nuevo), `main.jsx` |

## 1.3 Pop-ups propios

Las confirmaciones del navegador ("localhost dice...") se reemplazaron por pop-ups con el diseño de la app:

- Salir del formulario, con datos escritos o mientras se envía
- Escalar un reporte y marcarlo como atendido
- Borrar y reportar un mensaje del chat

El único aviso del navegador que queda es el de recargar o cerrar la pestaña con un reporte a medias. Los navegadores no permiten rediseñarlo.

**App:** `Confirmacion.jsx` (nuevo), `index.css`, `main.jsx`, `App.jsx`, `DetalleScreen.jsx`, `ChatRioScreen.jsx`

## 1.4 Datos del Río Curundú

Se corrigió el corregimiento (Curundú) y se agregaron cuenca, superficie, longitud, vertiente y uso.

**Fuentes:** Alcaldía de Panamá, Plan Estratégico Distrital (2021), tablas 1 y 25; Universidad de Panamá, revista REICIT; y la ley de corregimientos (Gaceta Oficial 28291-A, 2017).

**API:** `V11__datos_rio_curundu.sql` (nuevo)
**App:** `riosInfo.js`, `DetalleScreen.jsx`

## 1.5 Distancia para identificar el río

Un reporte se asigna a un río solo si su punto está a 500 m o menos del cauce (antes, unos 5.5 km). Más lejos se puede enviar igual y queda como "Punto sin identificar". Solo afecta a los reportes nuevos.

**App:** `seedReports.js`, `NuevoReporteScreen.jsx`

## 1.6 Río Santa María y corregimientos

- El Río Santa María pasa de Antón (Coclé) a Santa María (Herrera), con un punto de referencia sobre su cauce. Fuente: MiAmbiente, 2020, cuadro 44.
- El detalle dice "Corregimiento de referencia", porque un río puede cruzar varios.
- El rectángulo aproximado de la zona Azuero se amplió hacia el norte.

**API:** `V12__corregir_rio_santa_maria.sql` (nuevo)
**App:** `seedReports.js`, `generarReportes.js`, `panamaZonas.js`, `DetalleScreen.jsx`

## 1.7 Noticias con fecha

Se agregaron 4 noticias (12 en total). Todas muestran la fecha en que las publicó el medio y van de la más reciente a la más antigua. Siguen en una lista de la app, no en la base.

**App:** `seedReports.js`, `MapaScreen.jsx`, `fecha.js`

## 1.8 Ríos en el mapa del formulario

El mapa de "Nuevo reporte" muestra los ríos registrados en azul, con su nombre al acercarse, y una lista para ubicar cada uno. Elegir un río no marca el punto: solo mueve el mapa.

**App:** `RiosEnMapa.jsx` (nuevo), `NuevoReporteScreen.jsx`

## 1.9 Río Abajo

Se agregó el Río Abajo, que cruza San Miguelito y pasa a unos 500 m de su estación del metro. No tiene reportes de ejemplo. Su trazo incluye la quebrada que pasa junto a la estación y desemboca en él (1.8 km): los reportes a 500 m o menos de ella se asignan al Río Abajo.

**Fuentes:** Alcaldía de Panamá, Plan Estratégico Distrital (2021), Anexo 1, tablas 1 y 29; trazo y corregimiento, © colaboradores de OpenStreetMap.

**API:** `V13__rio_abajo.sql` (nuevo)
**App:** `riosTrazos.json`, `seedReports.js`, `riosInfo.js`

También se quitó la línea entrecortada de las tarjetas con autor (`index.css`, `MapaScreen.jsx`): ya dicen quién reportó.

Se corrigió un bucle: al abrir la ficha desde el chat del mismo río, la flecha ya no alterna sin fin entre la ficha y el chat (`App.jsx`).

El mapa de la ficha decía "N tramos con reportes activos" contando todos los reportes. Ahora dice "N reportes en el mapa · M activos" (sin atender y de los últimos 30 días, igual que en la pestaña Ríos), y los puntos no activos se ven claros (`DetalleScreen.jsx`).

## 1.10 Qué se probó

| Prueba | Resultado |
|---|---|
| Foco crítico: cálculo de respaldo | 7 de 7 |
| Foco crítico: endpoint con la API y la base reales | Respondió 200, con los mismos 5 ríos que la base |
| Correcciones en la API, sin conexión a la base | 7 de 7 |
| Correcciones en la app (Chrome, API simulada) | 25 de 25 |
| Pop-ups (Chrome, API simulada) | 16 de 16 |

Estas pruebas se ejecutaron fuera del proyecto y **no quedaron incluidas en él**.

## 1.11 Qué falta probar

- [x] Reiniciar la API: aplicó la V11, la V12 y la V13.
- [x] Crear un reporte con foto: quedó en la base, con su foto y su autor.
- [ ] Verlo en "Mis reportes".
- [ ] Fallar el login 3 veces y comprobar que el cuarto intento se bloquea.
- [ ] Cambiar el estado de un reporte y ver su historial. La base tenía 0 cambios registrados.
- [ ] Probar cámara, galería, GPS y pop-ups en un celular.

---

# 1b. Panel de administración

Plan completo en `PLAN-ADMINISTRADOR.md`.

| Fase | Estado |
|---|---|
| 0. Preparación | ✅ Copia en `respaldo-antes-panel-admin` (con el estado de la base) y plan y prototipo en GitHub |
| 1. Base de datos | ✅ Migraciones escritas y probadas. **Todavía no aplicadas** |
| 2. API | ✅ Activa (V14 a V17 aplicadas el 2 de diciembre) |
| 3. App ciudadana | ✅ Hecha y probada |
| 4. Panel | ✅ Hecho y probado: http://localhost:5173/admin.html |
| 5. Pruebas y documentación | ✅ Terminada el 2 de diciembre |

**Migraciones nuevas:**

| Archivo | Cambio |
|---|---|
| `V14__estados_revision_rechazado.sql` | Estados `en revisión` y `rechazado` en reportes e historial; `historial_estados.motivo` (hasta 200 caracteres), obligatorio al rechazar |
| `V15__configuracion_alertas.sql` | Tabla de una fila con la regla del foco: `min_reportes` (3, de 1 a 50), `ventana_dias` (30, de 1 a 365) y `campanita`, con RLS |
| `V16__usuarios_bloqueados.sql` | `usuarios.bloqueado` y `bloqueado_en`; un administrador no puede estar bloqueado |
| `V17__fuente_rios.sql` | `rios.fuente`: Alcaldía para Curundú y Río Abajo, ETESA para los demás |

**Cómo se probaron:** en una base PostgreSQL temporal en la computadora (PGlite), aplicando de V1 a V17 en orden, con 35 comprobaciones de las reglas nuevas: todas correctas. No se ejecutaron en la base real.

**Se aplican** al reiniciar la API con el código de la fase 2. Los datos existentes no cambian, salvo la fuente de cada río.

**API (fase 2):**

| Cambio | Detalle |
|---|---|
| Control de acceso | `ControlAcceso`: en cada petición comprueba en la base que la cuenta exista, no esté bloqueada y, para el panel, tenga el rol `ADMIN`. Quitar el rol o bloquear tiene efecto inmediato |
| Rutas del panel (`/api/admin/...`) | Reportes (todos, incluidos los rechazados), estado de uno o varios, asignar río, historial, CSV, estadísticas, regla del foco y cuentas (rol y bloqueo) |
| Estados | El panel cambia cualquier reporte abierto; uno cerrado (atendido o rechazado) solo se reabre. Rechazar exige motivo. Desde la app solo se puede escalar |
| Rechazados | Fuera de la lista pública, de los focos y de "Yo también". Su autor los ve en `GET /api/reportes/mios` con el motivo |
| Regla del foco | `GET /api/configuracion/alertas` (pública); los focos usan la regla guardada y cuentan como activos "nuevo", "en revisión" y "enviado a autoridad" |
| Cuentas bloqueadas | No inician sesión ni crean, confirman, escalan, suben fotos o escriben |
| Reglas de cuentas | Siempre queda un administrador; no se bloquea a un administrador ni se da el rol a una cuenta bloqueada |
| Ríos | `GET /api/rios` incluye la fuente; crear un río exige ser administrador (en la base) |

**Archivos nuevos:** `ControlAcceso`, `ConfiguracionService`, `AdminReporteService`, `AdminUsuarioService`, `AdminController`, `ConfiguracionController`, `EstadosReporte`, `ConfiguracionAlertas`, `ConfiguracionAlertasRepository` y `AdminDtos`.
**Archivos modificados:** `Usuario`, `Rio`, `Reporte`, `ReporteRepository`, `RioRepository`, `UsuarioRepository`, `ReporteService`, `AuthService`, `ComunidadService`, `ReporteController`, `RioController`, `FotoController`, `ComunidadController`, `SeguridadConfig`, `CorsConfig` y los DTO `ReporteResponse`, `RioResponse` y `CambioEstadoResponse`.

**App ciudadana (fase 3):**

| Cambio | Detalle |
|---|---|
| Estados nuevos | "En revisión" y "Rechazado" en el detalle, el historial y "Mis reportes". Con "En revisión", el botón dice "En revisión por el equipo" en vez de Escalar |
| Rechazados | No aparecen en el mapa ni en las listas. Su autor los ve en "Mis reportes" (ahora desde `/api/reportes/mios`) con el motivo; en su detalle hay un aviso y no se puede confirmar ni escalar |
| Historial | Muestra el motivo de cada cambio. Se pide con la sesión, así el autor ve el de su reporte rechazado |
| Regla del foco | Se lee de `/api/configuracion/alertas`: "activo", los conteos, la campanita, el cálculo de respaldo y los textos ("últimos N días") usan el mínimo y los días configurados. Sin servidor: 3 y 30 |
| Botón de administrador | Se quitó "Marcar como atendido (administrador)": esas acciones pasan al panel |
| Cuenta suspendida | Si un administrador la bloquea, la app cierra la sesión y muestra el aviso al abrirla o al intentar una acción |
| "Mis reportes" | Muestra el estado de cada reporte |

**Archivos:** `api.js`, `useReports.js`, `App.jsx`, `DetalleScreen.jsx` y `PerfilScreen.jsx`.
**Cómo se probó:** la app nueva contra la API de la fase 2 en la base temporal, con el administrador actuando por la API: 19 de 19 comprobaciones (rechazado y motivo, en revisión, escalar, regla 1 y 365 aplicada también en el respaldo, cuenta suspendida). Las pruebas anteriores de la app (con la API simulada) siguen pasando.

**Panel de administración (fase 4):** un segundo acceso del mismo proyecto (`admin.html`), con la misma API y base. Solo entran cuentas con el rol `ADMIN`; su sesión se guarda aparte de la de la app ciudadana.

| Pantalla | Qué hace |
|---|---|
| Acceso | Inicio de sesión real; rechaza cuentas ciudadanas; "Mantener la sesión" |
| Resumen | Nuevos (48 h), activos, focos y ríos con reportes activos, por zona de la base; mapa real; focos; recientes; campanita |
| Reportes | Búsqueda sin tildes (río, zona, número, tipo, autor, descripción); filtros por los 5 estados, activos y sin identificar; orden; cambio en grupo (avisa cuáles no cambiarán) |
| Detalle | Foto, descripción, tipos, marcas, confirmaciones, fecha, zona, autor (ver sus reportes, bloquear o desbloquear), mapa con el cauce, asignar río (ordenados por cercanía), historial con motivo; acciones según el estado (rechazar con motivo, en revisión, a la autoridad, atendido, reabrir) |
| Ríos y ficha | Los 12 ríos de la base, filtros "Con foco crítico" y "Faltan datos"; ficha con datos y fuente, y estadísticas reales (por mes, tipo, estado, severidad y marcas) |
| Ajustes | Regla del foco y campanita; administradores (dar o quitar el rol; nunca el último); cuentas bloqueadas; buscar cuentas; exportar CSV con filtros; cerrar sesión |

En computadora: menú lateral y el detalle junto a la lista. En celular: barra inferior.

**Archivos:** `admin.html`, `vite.config.js` y la carpeta `src/admin/` (`main.jsx`, `AdminApp.jsx`, `apiAdmin.js`, `util.js`, `componentes.jsx`, `admin.css` y `pantallas/`).
**Cómo se probó:** el panel contra la API de la fase 2 en la base temporal: 56 de 56 comprobaciones (acceso, cifras contra la API, búsqueda, cada estado, motivo, grupo, asignar río, bloqueo, ficha, estadísticas, regla, roles, CSV, computadora y celular sin desbordes, sesión y pérdida del rol). Las pruebas de la app ciudadana siguen pasando.

**Fase 5 (2 de diciembre):** con la API y la base **reales**, solo lecturas: V14 a V17 aplicadas sin fallas, regla del foco en 3 y 30, 12 ríos con fuente, 2 administradores, la lista pública sin rechazados y todas las rutas del panel rechazan a quien no inicia sesión (401). La app y el panel abren con los datos reales, sin errores ni peticiones fallidas. Las acciones del panel con la sesión de un administrador se probaron en la base temporal (fase 4), para no dejar datos de prueba en la base real. Se actualizaron `ANALISIS.md`, `CONTEXTO-RIOS-PTY.md`, `PLAN-ADMINISTRADOR.md` y el README.

**Cómo se probó la API:** la API compilada se ejecutó contra una base PostgreSQL temporal (PGlite) con las 17 migraciones: 93 de 93 comprobaciones correctas (permisos, estados, motivo, grupo, asignar río, regla del foco, bloqueo, último administrador, CSV, estadísticas y lo que ya existía). La app ciudadana actual también funcionó contra esa API. No se usó la base real.

# 2. Qué hay que cambiar

Cosas que ya existen, pero fallan o necesitan un ajuste. Los tiempos son estimados.

## 2.1 Fallas de funcionamiento

| Problema | Qué cambiar | Tiempo |
|---|---|---|
| **La app no se recupera sola.** Si se abre con la API apagada, sigue con datos de ejemplo hasta recargar. Tampoco aparecen los reportes nuevos de otras personas | Volver a pedir los reportes cada cierto tiempo y al regresar a la app | 2-3 h |
| **Destino de login olvidado.** Al salir del login con ←, el siguiente inicio de sesión puede llevar a la pantalla anterior | Olvidar el destino al salir | 30 min |
| **"Reportes activos" incorrecto** en el mapa del detalle: también cuenta los atendidos | Contar solo los activos y decidir si el mapa oculta los atendidos | 30 min |
| **Acciones sobre datos de ejemplo.** Sin servidor, "Yo también" y "Escalar" siguen activos y fallan | Desactivarlos con "No disponible sin servidor" | 30 min |
| **"Cerca de mí" puede quedarse esperando** si no se responde al permiso del GPS | Agregar un tiempo límite, como en el formulario | 30 min |

## 2.3 Datos

- **Los focos críticos dependen de los ejemplos.** De los 33 reportes que los causan, 30 son de ejemplo. Sin ellos, ningún río llega a 3. Hay que etiquetarlos o separarlos antes de publicar.
- **Los focos actuales desaparecerán en diciembre** si no hay reportes nuevos. Último día de cada uno: Juan Díaz, 13; La Villa, 18; Curundú y Matasnillo, 19; Pacora, 24. Importa si la presentación es después.
- **Corregimientos por verificar:** Curundú, Tuira y Santa María ya se revisaron; faltan los otros 8.
- **La API no comprueba la ubicación:** acepta cualquier punto del mundo y el río que le envíe la app.

## 2.4 Configuración antes de una demostración o de publicar

- **Registro en una misma red wifi:** solo se permiten 3 cada 15 minutos. Para una demostración, subir `app.intentos.registro` en `application.properties` y reiniciar la API.
- **CORS:** la API solo acepta la app desde `localhost:5173` y `127.0.0.1:5173`. Hay que agregar la dirección pública en `CorsConfig.java`.
- **Dirección de la API:** cambiar `VITE_API_URL` en el `.env` de la app y volver a compilarla.
- **Límite de intentos detrás de un proxy:** configurar la IP real del visitante. Si no, todos compartirían el mismo límite.
- **Los intentos se guardan en memoria:** se borran al reiniciar la API y no se comparten entre varios servidores.

---

# 3. Qué hay que realizar

Funciones y trabajos que todavía no existen.

## 3.1 Prioridad alta

| Tarea | Detalle | Tiempo |
|---|---|---|
| **Guardar el proyecto en git** | La carpeta principal, la API y la 2.0 no están en un repositorio. Agregar `.gitignore` y no subir claves | 30 min |
| **Leer los ríos desde la base** | La app usa listas fijas (`riosConocidos` y `riosInfo.js`) y no llama a `GET /api/rios`. Guardar la última lista en el dispositivo como respaldo. | 1 día |
| **Evitar reportes duplicados** | Un código único por reporte (UUID), con una migración V14. Si la API recibe un código repetido, devuelve el reporte que ya existe | 3-4 h |
| **Publicar la API y la app** | Incluye la configuración de la sección 2.4 | 1-2 días |

## 3.2 Funciones para el usuario

| Tarea | Tiempo |
|---|---|
| Mostrar el estado de cada reporte en "Mis reportes" | 1-2 h |
| "Reportar una actualización" desde el detalle y río preseleccionado | 2-3 h |
| Editar o eliminar mi reporte | 1-2 días |
| Cambiar nombre o contraseña y eliminar la cuenta | 1 día |
| Avisar si ya hay un reporte cerca y ofrecer "Yo también" | Por estimar |
| Aviso de privacidad: el nombre del autor y de quien escala es público | 2-3 h |
| Verificar el correo al registrarse | 1 día |
| Ampliar las fotos de la galería | 2 h |
| Actualizar los mensajes sin leer periódicamente | 1 h |
| Filtros, severidad y tarjetas usables con teclado | 2-3 h |

## 3.3 Calidad y mantenimiento

- **Pruebas automáticas:** el proyecto solo tiene la que trae Spring. **No ejecutar `mvnw test` a secas**, porque esa prueba se conecta a la base real y aplicaría cualquier migración nueva.
- **Límite de fotos por usuario:** hoy una persona puede subir todas las que quiera.
- **Fotos huérfanas:** si la foto sube y el reporte no se crea, queda en Storage.
- **Paginación:** `GET /api/reportes` envía todos los reportes. Con 101 no es problema; con miles, sí.
- **Documentos desactualizados:** `README.md` e `INFORME_USUARIO.md` (carpeta 2.0) y `contexto-proyecto.txt`.

---

# 4. Para después o fuera del alcance

| Tema | Decisión |
|---|---|
| **Panel de administrador** | Para después: ya hay un wireframe |
| **"Escalar a autoridad"** | Se usará con la pantalla de administrador. Hoy solo cambia el estado: **no envía nada a MiAmbiente**, aunque el texto lo sugiere |
| **Noticias desde la base** | Se recomienda dejarlas para el panel de administrador |
| **Reportes sin conexión** | Fuera del alcance por ahora. El código existente **sigue activo** y tiene fallas conocidas: puede perder reportes pendientes |
| **Recuperar contraseña por correo** | Fuera del alcance por ahora |

**Para el panel de administrador:** hoy no hay ningún usuario ADMIN. Además, el rol va dentro de la sesión: al quitárselo a alguien, conserva el permiso hasta 7 días.

---

# 5. Orden recomendado

1. Guardar el proyecto en git.
2. Reiniciar la API y completar las pruebas de la sección 1.11.
3. Corregir las fallas de la sección 2.1.
4. Evitar los reportes duplicados.
5. Leer los ríos desde la base.
6. Publicar la API y la app.
7. Panel de administrador.

---

# 6. Copias de seguridad

Las carpetas `respaldo-antes-...` se borraron el 1 de diciembre de 2026, después de probar los cambios. Las versiones anteriores quedan en el historial de la rama `rios-pty-2.0` en GitHub (desde el commit `d7cde07`).

| Carpeta | Contenido |
|---|---|
| `rios-panama-app` | App original, conectada al repositorio de GitHub de la versión anterior |
| `rios-panama-original-respaldo` | Copia completa de `rios-panama-app`. Junto con ella, son las únicas copias de `INFORME_SUPABASE.md`, que no está en GitHub |
| `rios-panama-github` | Copia local del repositorio de GitHub: aquí se preparan los cambios que se suben |
