# Ríos PTY 2.0: análisis del sistema

**Fecha:** 1 de diciembre de 2026 (actualizado el 2 de diciembre)
**Alcance:** app (React), API (Spring Boot), base de datos y almacenamiento de fotos (Supabase)

**Conclusión:** el flujo principal funciona de principio a fin: crear un reporte con foto, verlo, confirmarlo, escalarlo y conversar sobre el río. Faltan arreglos antes de presentar y, sobre todo, antes de publicar.

**Actualización (2 de diciembre):** ya existe el panel de administración (`PLAN-ADMINISTRADOR.md`). Con él quedan resueltos A5 y, en parte, M13; y se decidió tratar como reales los reportes de ejemplo (A4).

**Cómo se comprobó cada punto:**

| Símbolo | Significado |
|---|---|
| 🟢 | Con la API y la base reales (sin crear ni cambiar datos) |
| 🔵 | En Chrome, con la API simulada |
| ⚪ | Revisando el código |

**Estado:** ✅ funciona · 🔧 por corregir · ✔️ corregido después del análisis

---

## 1. Qué funciona

| Flujo | Estado | Prueba |
|---|---|---|
| API y base de datos al día (migración V13, 12 ríos, 102 reportes) | ✅ | 🟢 |
| Crear un reporte con foto, ligado a su autor | ✅ | 🟢 🔵 |
| Ver el reporte en "Mis reportes" | ✅ | 🔵 |
| Escalar a la autoridad, con historial de estados | ✅ | 🟢 🔵 |
| "Yo también" (confirmar un reporte) | ✅ | 🟢 🔵 |
| Focos críticos calculados por la API | ✅ | 🟢 |
| Detección del río y ríos dibujados en el formulario | ✅ | 🔵 |
| Registro, inicio de sesión y sesión vencida | ✅ | 🔵 |
| Enviar mensajes en la Comunidad | ✅ | 🔵 |
| Bloqueo tras 3 intentos fallidos de inicio de sesión | ✅ | 🟢 |
| Rechazo de acciones sin sesión o con una sesión falsa | ✅ | 🟢 |
| Rechazo de peticiones desde otros sitios web | ✅ | 🟢 |
| Provincia y corregimiento iguales en la app y en la base (12 de 12 ríos) | ✅ | 🟢 |
| Tablas de datos protegidas en Supabase | ✅ | 🟢 |

**No probado todavía:** celular real (cámara y GPS), varias personas a la vez y rendimiento con muchos datos.

---

## 2. 🔴 Riesgo crítico: antes de presentar


| # | Problema | Consecuencia | Prueba | Tiempo | Estado |
|---|---|---|---|---|---|
| C2 | La cola de reportes pendientes falla (detalle abajo) | Se pierden o duplican reportes | 🔵 | 2-4 h | 🔧 |
| C3 | La app dice "Ya enviado a MiAmbiente / ANAM", pero no envía nada | Afirmación falsa al usuario; además, ANAM fue reemplazada por MiAmbiente en 2015 | ⚪ | 20 min | 🔧 |

**C2 en detalle.** Cuando un reporte no se puede enviar, la app lo guarda en el navegador y lo reintenta después:

1. **No avisa bien.** Si falla la foto, vuelve al mapa y dice "datos de ejemplo". Al recargar, el pendiente queda invisible.
2. **Pierde reportes.** Si la API rechaza un pendiente por sus datos, lo borra sin avisar.
3. **Duplica.** Si se recarga la página mientras envía, un reporte se crea dos veces.
4. **Borra el nuevo.** Un reporte que entra a la cola mientras se envían otros se pierde.

**Recomendación:** como los reportes sin conexión están fuera del alcance, quitar la cola. Si el envío falla, mostrar el error y conservar el formulario (unas 2 h). Evitar duplicados por completo requiere la migración V14.

---

## 3. 🟠 Riesgo alto

| # | Problema | Prueba | Tiempo | Estado |
|---|---|---|---|---|
| A1 | Buscar sin tilde no encuentra nada ("curundu", "rio abajo") en Inicio, Ríos y Comunidad | 🔵 | 30 min | 🔧 |
| A2 | El botón Atrás del navegador o del celular sale de la app | 🔵 | 2-3 h | 🔧 |
| A3 | Si la app se abre con la API apagada, no se recupera sola al encenderla | 🔵 | 1-2 h | 🔧 |
| A4 | Los reportes de ejemplo (98 de 102) no están identificados como tales | 🟢 🔵 | 1-2 h | ➖ Decidido: se tratan como reales |
| A5 | Nadie podía atender, corregir ni rechazar reportes: no había administradores | 🟢 | Con el panel | ✔️ Resuelto con el panel |
| A6 | Validaciones y límites pendientes en la API (detalle en el documento interno) | ⚪ | 1 día | 🔧 |

---

## 4. 🟡 Riesgo medio

| # | Problema | Prueba | Tiempo | Estado |
|---|---|---|---|---|
| M1 | "Reportes activos" también contaba los atendidos y los antiguos | 🔵 | 15 min | ✔️ Corregido |
| M2 | "Punto sin identificar" aparece como un río más en la pestaña Ríos (13 en vez de 12) | 🔵 | 20 min | 🔧 |
| M3 | Ficha → chat → "Ver ficha" → volver alternaba sin fin entre las dos pantallas | 🔵 | 1 h | ✔️ Corregido |
| M4 | Tras salir del inicio de sesión con ←, el siguiente inicio lleva a otra pantalla | 🔵 | 15 min | 🔧 |
| M5 | Si se sale del formulario mientras se envía, la app luego cambia de pantalla sola | 🔵 | 30 min | 🔧 |
| M6 | "Cerca de mí" se queda buscando si el GPS no responde | 🔵 | 20 min | 🔧 |
| M7 | Sin API, "Yo también" sobre un reporte de ejemplo da un error confuso | 🔵 | 20 min | 🔧 |
| M8 | Ajustes de seguridad en el inicio de sesión y la configuración (detalle en el documento interno) | 🟢 ⚪ | 1-2 días | 🔧 |
| M14 | El nombre del autor, la ubicación exacta y la foto son públicos, sin aviso de privacidad | 🟢 | 2 h | 🔧 |
| M15 | Los focos críticos dependen de los reportes de ejemplo y desaparecen entre el 13 y el 24 de diciembre | 🟢 | Decisión | 🔧 |
| M16 | Las herramientas de desarrollo (Vite) tienen fallas conocidas; afectan solo a la computadora donde se programa, no a los usuarios | 🟢 | 20 min | 🔧 `npm audit fix` |
| M17 | No hay pruebas automáticas, y la única existente se conecta a la base real | ⚪ | 1-2 días | 🔧 |

**Sobre M2.** "Punto sin identificar" significa que no hay **uno de los 12 ríos registrados** a 500 m o menos; puede ser otro río, un tramo no dibujado o un lugar sin río. Corregir M2 solo lo muestra aparte. Para identificar esos puntos se propone, después de la presentación, que quien reporta sugiera el nombre y un administrador lo confirme.

---

## 5. 🟢 Riesgo bajo

- Al recargar en un detalle, la app vuelve al inicio. 🔵
- Tocar una alerta de la campanita no abre el río. 🔵
- El chat no retira en vivo los mensajes borrados u ocultos. ⚪
- Los puntos de referencia de 5 ríos están a 5-9 km de su cauce: Chagres, Changuinola, Bayano, Tuira y Chiriquí Viejo. 🟢
- Los focos cuentan 31 días y la tendencia, 30. ⚪
- Hay 3 fotos sin reporte en el almacenamiento. 🟢
- Si falta el archivo `.env`, la app busca la API en el puerto 8080. 🟢
- La Comunidad es la parte más lenta (1.1 s): hace una consulta por cada canal con mensajes sin leer. 🟢
- Filtros y tarjetas no se pueden usar con el teclado. ⚪

---

## 6. Orden recomendado

**Antes de presentar (4-5 h):**
1. C2: quitar la cola y mostrar el error.
2. C3: cambiar el texto (por ejemplo, "Marcado para la autoridad").
3. A1: búsqueda sin tildes.
4. M2, M4, M6 y M7.

**Si queda tiempo:** A4, A3 y M5.

**Antes de publicar:** A2, A6 a A8, M8 a M17, reportes duplicados (V14), CORS, HTTPS y el límite de intentos detrás de un proxy.

**Después:** los puntos de riesgo bajo.

**El día de la presentación:** iniciar la API con anticipación, comprobar que la clave de Supabase sea la secreta, abrir la app sin avisos amarillos y tener internet estable. El plan gratuito de Supabase puede pausar el proyecto tras varios días sin uso: abrirlo el día anterior.
