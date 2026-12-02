# Ríos PTY 2.0: cambios y pendientes

**Fecha:** 1 de diciembre de 2026

Este documento reúne lo que ya se hizo, lo que falta por hacer y lo que existe pero hay que cambiar.

El análisis completo del sistema, con cada punto por riesgo, está en `ANALISIS.md`.

- **App:** React, carpeta `rios-panama-app 2.0`
- **API:** Java y Spring Boot, carpeta `rios-panama-api`
- **Base de datos:** PostgreSQL en Supabase, migraciones V1 a V13 (todas aplicadas)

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

Están en la carpeta principal. Cada una contiene el código **anterior** a ese cambio.

| Carpeta | Contenido |
|---|---|
| `respaldo-antes-foco-critico` | App y API antes del foco crítico |
| `respaldo-antes-correcciones` | App y API antes de las 7 correcciones |
| `respaldo-antes-popups` | App antes de los pop-ups |
| `respaldo-antes-conteos` | Los archivos que cambiaron al corregir el conteo de activos de la ficha |
| `respaldo-antes-bucle` | Los archivos que cambiaron al corregir el bucle de la ficha y el chat |
| `respaldo-antes-rayas` | Los archivos que cambiaron al quitar las rayas de las tarjetas |
| `respaldo-antes-quebrada` | Los archivos que cambiaron por la quebrada del Río Abajo |
| `respaldo-antes-rio-abajo` | Los archivos que cambiaron por el Río Abajo |
| `respaldo-antes-rios-formulario` | Los archivos que cambiaron por los ríos en el formulario |
| `respaldo-antes-noticias` | Los archivos que cambiaron por las noticias y el Río Santa María |
| `respaldo-antes-500m` | Los archivos que cambiaron por la distancia de 500 m |
| `respaldo-antes-curundu` | Los archivos existentes que cambiaron por el Río Curundú |

Conviene conservarlas hasta completar las pruebas y guardar el proyecto en git.
