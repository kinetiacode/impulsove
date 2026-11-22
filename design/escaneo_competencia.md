# Escaneo de Aplicaciones Referentes y Ecosistema Local

> **Objetivo:** Auditar las aplicaciones internacionales mencionadas en el Plan Maestro v2 y las plataformas activas en Venezuela para extraer patrones ganadores de UX/producto, evitar errores comprobados y blindar el MVP.

---

## 1. Referentes Internacionales (Auditoría Real)

### A. Tusdesafios (Chile) — *Verificada en App Store*
* **Perfil:** Desarrollador independiente (Ariel Cordiviola). App ultraligera (**6.8 MB**), lanzada en mayo de 2026 con iteraciones rápidas hasta v1.6.1. Monetiza con **publicidad**.
* **Qué hace excepcionalmente bien:**
  * **Evolución pragmática:** Arrancó muy liviana (solo feed y ficha limpia) y fue sumando valor en actualizaciones quincenales: filtros deslizables, mapa con **agrupación automática de pines (clustering)**, notificaciones push y cuenta regresiva.
  * **Cuenta regresiva ("Countdown"):** En el perfil/inicio te recibe un contador de cuántos días faltan para tu próxima carrera guardada. Genera retención emocional sin necesidad de funciones sociales complejas.
  * **Sin fricción de pagos:** Muestra información clara (categoría, chips de distancia, fecha, mapa, Instagram del organizador) y redirige a la inscripción externa.
  * **V2 validada:** En su v1.3.1 agregaron un *"Análisis IA en tu perfil"* basado únicamente en los eventos que el usuario marcó. Confirma que la IA funciona como *update* futuro y no como requisito del MVP.
* **Qué adaptar a Venezuela:** Mantenerla igual de liviana (clave para Android de gama baja y datos móviles), copiar la cuenta regresiva para "Mis Eventos" y añadir el **botón nativo de WhatsApp** + **Run Clubs semanales**.

---

### B. MiCarreraPR (Puerto Rico)
* **Perfil:** Desarrollada sobre infraestructura *white-label* (Tracx / Max Vogel Group). App pesada (**114.7 MB**). Es la plataforma de una productora/cronometradora, no un agregador neutral.
* **Qué hace bien:** Funciona como hub central por evento (noticias de última hora de la carrera, mapas de recorrido).
* **Errores reales detectados en reseñas de usuarios (Google Play, julio 2026):**
  * *"Los eventos aparecen fuera de orden de fecha."*
  * *"No tienen una manera clara de ver los eventos a los que ya estás apuntado."*
* **Lección clave para nuestro MVP:** El orden cronológico estricto (próximos primero, vencidos ocultos o archivados automáticamente) y una pestaña **"Mis Eventos"** limpia e instantánea son innegociables.

---

### C. Runnun (España)
* **Perfil:** Agregador 100% enfocado en *trail running* (carreras de montaña). Modelo gratuito para corredores y organizadores.
* **Qué hace excepcionalmente bien:**
  * **Crowdsourcing controlado (`+` "Soy corredor"):** Permite que cualquier corredor sugiera una carrera faltante desde un formulario rápido; el equipo la verifica y publica.
  * **Argumento B2B brillante para organizadores:** Les dice *"Usa nuestra app para ver qué carreras hay en tu fecha y no coincidir con otra en tu misma provincia"*. Este argumento es oro puro para convencer a organizadores en Caracas, Valencia y Lechería.
  * **Alertas de valor real:** Notificaciones de *"Apertura de inscripciones"* (para no quedarse sin cupo).
* **Qué adaptar a Venezuela:** Incluir un botón discreto de **"Sugerir evento / Reportar error"** en la app (conectado a la tabla `submissions` de Supabase) y usar el argumento de *"evitar choques de fechas"* al hablar con promotoras.

---

### D. Zona Runners (España)
* **Perfil:** App de nicho (~590 descargas en Android, 20.1 MB). Mezcla buscador de carreras populares con portal de noticias y registro de logros.
* **Qué revela su bajo crecimiento:** Intentar ser un medio de noticias deportivas desde el día 1 diluye la propuesta de valor y exige demasiado mantenimiento editorial.
* **Lección clave:** Mantener la regla del Plan v2: **cero sección de noticias en v1**. Entrar, filtrar, guardar, agregar al calendario y compartir por WhatsApp.

---

## 2. Ecosistema Local en Venezuela (Aliados, no enemigos)

### A. Hipereventos (`hipereventos.com`)
* **Rol:** Principal productora y gestora de inscripciones/cronometraje (Caracas Rock 10K, La Media Hipereventos, Maratón CAF, Reto Impronta).
* **Datos clave que muestran:** Modalidades (`5K`, `10K`, `21K`), ubicación exacta, fecha y **disponibilidad/porcentaje de cupos** (ej. *"82.8% inscrito / Últimos cupos"*).
* **Hueco:** Solo listan sus propios eventos. No tienen app agregadora neutral ni incluyen carreras de otras productoras ni *run clubs*.

### B. Retos Venezuela (`retosvenezuela.com`)
* **Rol:** Plataforma integral con pagos en cuotas (`RetosPAY`), billetera en USD (`RetosWallet`), club de puntos y transmisión (`RetosTV`).
* **Datos clave que muestran:** Superficie (`Asfalto`, `Trail`), contador (`Faltan X días`), precios en **USD y referencia en Bs**, y eventos temáticos/nocturnos.
* **Hueco:** Ecosistema cerrado solo a sus carreras.

---

## 3. Matriz de Decisiones Derivadas del Escaneo

| Patrón Detectado | Origen | Acción en Nuestro MVP (v1) |
| :--- | :--- | :--- |
| **App ultraligera (<15-20 MB)** | Tusdesafios | Priorizar imágenes comprimidas, caché local y cero dependencias pesadas. |
| **Orden cronológico estricto + Caducidad** | Error de MiCarreraPR | Filtrar por `start_date >= today` por defecto y ordenar ascendente. |
| **Cuenta regresiva ("Faltan X días")** | Tusdesafios + Retos VE | Mostrar banner de cuenta regresiva en "Mis Eventos" y en la ficha. |
| **Etiqueta de superficie y modalidad** | Retos VE + Runnun | Chips claros: `Asfalto`, `Trail`, `Hyrox`, `Run Club`, `Gratis`, `5K / 10K`. |
| **Sugerir evento / Reportar error** | Runnun | Botón en ajustes y en cada ficha conectado a `submissions`. |
| **Run Clubs recurrentes** | Necesidad local (Pace 0 Run) | Diferenciador #1: sección/filtro propio con día fijo semanal y punto de encuentro. |
| **Redirección con medición de clics** | Tusdesafios + Hipereventos | Registrar `click_events` antes de abrir el link externo para vender pauta en Mes 2-3. |