# Fuentes para la ingesta diaria de eventos — RutaVE

> Revisado el **2026-11-22** con peticiones manuales identificadas como `RutaVE-bot`.
> La ingesta **nunca publica sola**: todo lo que encuentra cae en `ingest_candidates`
> (`status = 'pending'`) y una persona del equipo lo aprueba, lo rechaza o lo marca como duplicado
> desde el dashboard de Supabase. Implementación: `supabase/functions/ingest/`.

## Criterios

| Criterio | Qué se exige para marcar una fuente como **apta** |
|---|---|
| robots.txt | La ruta del listado y de las fichas no está en `Disallow` para `*`, `ImpulsoVE-bot` ni `RutaVE-bot` (nombre anterior). |
| Términos | No prohíben de forma expresa el acceso automatizado, el *scraping* ni la reutilización de datos fácticos (fecha, lugar, distancias, precio, enlace). |
| Volumen | Una pasada diaria con ≤ 1 petición/segundo por dominio y pocas decenas de peticiones en total. |
| Datos | Solo datos fácticos del evento + enlace a la web oficial. No copiamos descripciones largas, fotos ni datos de participantes. |
| Neutralidad | Publicamos el enlace oficial del organizador; nunca intermediamos la inscripción. |

Recomendaciones: **apta** (adaptador implementado) · **pedir permiso** (escribir al dueño antes de
automatizar; mientras tanto, carga manual o vía `submissions`) · **descartar**.

**Instagram, Facebook, Threads y WhatsApp (Meta) quedan excluidos** de forma permanente: sus
términos prohíben la recolección automatizada sin permiso escrito (regla del `CLAUDE.md`, §1
"Fuera de alcance v1"). Los handles de IG que aparecen en las fichas se guardan solo como enlace.

## Resumen

| Fuente | Deportes | Listado | Datos estructurados | robots.txt | Términos | Recomendación |
|---|---|---|---|---|---|---|
| **Hipereventos** — hipereventos.com | Running, caminata, funcional | `https://hipereventos.com/eventos` | **Sí**: JSON de Inertia.js en `data-page` (fecha, hora, lugar, modalidades con `distance_km`, precio en USD) | `User-agent: *` / `Disallow:` (vacío → todo permitido) | `/terms` no menciona acceso automatizado | **Apta** ✅ |
| **Retos Venezuela** — www.retosvenezuela.com | Running, caminata, trail, vertical | `https://www.retosvenezuela.com/eventos/` | Parcial: calendario HTML + `data-end-date` en los contadores; precios WooCommerce con referencia en USD. Sitemap `wp-sitemap.xml`; Store API pública | Solo bloquea `/wp-admin/`, carrito y logs de WooCommerce; permite `/eventos/` y las fichas | No hay términos generales del sitio; los T&C de cada evento son de inscripción y no tratan el acceso automatizado | **Apta** ✅ |
| **FEVEDA** — feveda.org | Natación, aguas abiertas | `https://feveda.org/resultados/` | **Sí**: JSON-LD con nombre, fechas y sede | `User-agent: *` solo bloquea `/wp-admin/` | No publica términos (revisado 2026-12-02); conviene pedir permiso escrito | **Apta** ✅ (competencias federadas) |
| My-Chips — my-chips.com | Cronometraje (Retos y otros) | — (SPA con live tracking; resultados en Sporthive) | No para calendario | `/robots.txt` → 404 | No encontrados | **Pedir permiso**: publica resultados, no calendario; útil como aliado para confirmar fechas |
| World Triathlon — triathlon.org | Triatlón, duatlón (Copa Américas Anzoátegui, Duatlón Mérida 2026) | `https://triathlon.org/events?country=VEN` | Probable: World Triathlon ofrece una API para desarrolladores con API key (no verificado en esta revisión) | Permite `/events`; solo bloquea vistas previas | No revisados; una API con key implica aceptar sus términos | **Pedir permiso** (solicitar API key; cubre solo eventos federados internacionales) |
| Federación Venezolana de Triatlón (FEVETRI) | Triatlón | Sin web propia operativa (dominios `.org.ve`/`.com` no responden) | — | — | — | **Descartar** por ahora; reevaluar si publican web |
| Federación Venezolana de Ciclismo / Atletismo | Ciclismo, atletismo | Sin calendario web consultable (comunican por redes de Meta) | — | — | — | **Descartar** (canal = Instagram, excluido). `fva.org.ve` es la Federación de **Ajedrez** |
| ITRA — itra.run | Trail (p. ej. Tiquitrail / Santa Teresa Race 13K) | `https://itra.run/Races/FindRaces` | No público | Responde **202 con desafío anti-bot** incluso para robots.txt | No se pudieron leer (desafío anti-bot); el propio bloqueo indica que no quieren acceso automatizado | **Descartar** (agregador internacional, no fuente oficial; usar como pista manual) |
| Trace de Trail — tracedetrail.fr | Trail | Fichas por evento | No | `Disallow:` vacío | Contenido aportado por organizadores; reutilización no autorizada | **Pedir permiso** (agregador; pocas carreras VE) |
| Finishers — finishers.com | Running, trail | `/d/america-do-sul/venezuela` | API privada | Bloquea filtros `/courses?…` | No se pudieron leer (página de términos renderizada en cliente) | **Descartar** (agregador de terceros: no es fuente oficial y duplica a los organizadores) |
| Ahotu — ahotu.com | Running, trail, triatlón | `/calendar/venezuela` | No | Bloquea `/api/` y filtros del calendario | No se pudieron leer: responde 202 con desafío anti-bot | **Descartar** (agregador; el bloqueo indica que no quieren bots) |
| Avaibook Sports — avaibooksports.com | Varios (p. ej. "4 Horas por Venezuela") | Fichas por evento, sin listado por país | No | Bloquea `/ajax/`, `/zona_privada/`, diplomas | No revisados (plataforma española de inscripciones) | **Pedir permiso** (pocos eventos VE, hay que buscarlos uno a uno) |
| Ticketmundo — ticketmundo.com | Conciertos; ocasionalmente deportes | SPA sin listado deportivo en el HTML | No | `Allow: /` (sitemap mal configurado: `undefined/sitemap.xml`) | Términos de compra de entradas | **Descartar** por bajo rendimiento: casi no tiene eventos deportivos |
| HYROX — hyrox.com | Hyrox | `https://hyrox.com/find-my-race/` | No | `Allow: /` pero `Content-Signal: ai-train=no, use=reference` y bloqueo a crawlers de IA | Marca registrada; eventos oficiales no llegan a VE | **Pedir permiso** solo si anuncian sede en VE; los "Hyrox-style" locales se publican por Instagram |
| Instagram / Facebook / Threads | Todos | — | — | — | Prohíben recolección automatizada | **Excluido** ⛔ |

## Detalle de las fuentes aptas

### Hipereventos (`hipereventos`)

- **Stack:** Laravel + Inertia.js. Cada página SSR trae el estado completo en
  `<div id="app" data-page="{…JSON…}">`, por lo que no hace falta parsear el DOM.
- **Listado:** `GET /eventos` → `props.events` (paginado Laravel: `data`, `next_page_url`).
  Cada ítem: `slug`, `title`, `date` (`YYYY-MM-DD`), `time` (`HH:MM`, hora local de Caracas),
  `place`, `categories`, `pricing.price_usd`, `pricing.is_free`, `is_past`, `registration_allowed`.
- **Ficha:** `GET /eventos/{slug}` → `props.event.race_modes[]` con `name`, `distance_km` y
  `final_price.usd`. La pedimos solo para eventos futuros (≈ 4–12 peticiones al día).
- **URL oficial de inscripción:** `https://hipereventos.com/eventos/{slug}`.
- **Limitaciones:** `place` no siempre incluye la ciudad (todas las carreras actuales son en
  Caracas); se infiere con un diccionario pequeño y, si no hay certeza, queda vacío para el revisor.
  La tasa BCV y los cupos se ignoran (cambian a diario y provocarían falsos "cambios").

### Retos Venezuela (`retosvenezuela`)

- **Stack:** WordPress + WooCommerce + Elementor (tema Woodmart).
- **Listado:** `GET /eventos/` tiene dos bloques que se combinan:
  1. Pestañas "CALENDARIO {año}" con un `<h4>` por evento: `DOM 13 - SANTA CORRE`
     (el mes sale del orden de la pestaña).
  2. Banners con contador `data-end-date="2026-12-06 07:00"` y enlace "VER MÁS" a la ficha
     (dan la hora y la URL). El widget declara `data-timezone="GMT"`, pero las horas son claramente
     locales (07:00 de una carrera matutina), así que se interpretan en `America/Caracas`.
  Se emparejan por fecha; los eventos solo presentes en el calendario usan `/eventos/` como enlace
  y los que solo tienen banner toman el título de la ficha.
- **Ficha:** dos plantillas (`rvho__lkm` y la grilla de productos `wd-entities-title`). Cada
  modalidad trae precio en Bs. y una referencia en USD (`<span class="rvusd-ref">$35,00</span>`).
  Se descartan productos que no son inscripción (franelas, grabado de medalla, seguros…).
- **Alternativa más limpia:** Store API pública `GET /wp-json/wc/store/v1/products` (permitida
  por robots.txt). No se usa porque mezcla mercancía y no trae la fecha del evento.
- **Limitaciones:** las fichas no traen ciudad/estado estructurados → quedan para el revisor.

## Lo que no hacemos

- No iniciamos sesión, no llamamos endpoints de inscripción/pagos/cupos (`/api/events/*`,
  `/carrito`, `?add-to-cart=`), no descargamos imágenes ni guardamos datos personales.
- No reintentamos agresivamente: un fallo deja `last_status = 'error: …'` en `ingest_sources`
  y se reintenta al día siguiente.
- Si un organizador pide que no lo indexemos, basta con `update ingest_sources set enabled = false`.

## Próximos pasos sugeridos

1. Escribir a Hipereventos y Retos Venezuela para avisar del bot (cortesía; ambos ganan tráfico
   con el enlace oficial) y pedir, si existe, un feed JSON/iCal.
2. Confirmar si World Triathlon ofrece API key para los eventos federados y pedirla.
3. Reevaluar cada trimestre: nuevas cronometradoras/ticketeras con web propia.

## Fuentes consultadas

- https://hipereventos.com/robots.txt · https://hipereventos.com/eventos · https://hipereventos.com/terms
- https://www.retosvenezuela.com/robots.txt · https://www.retosvenezuela.com/eventos/ · https://www.retosvenezuela.com/wp-sitemap.xml
- https://triathlon.org/events/2026-americas-triathlon-cup-and-central-american-and-caribbean-championships-anzoategui
- https://triathlon.org/federations/federacion-venezolana-de-triatlon-fevetri
- https://itra.run/Races/RaceDetails/Tiquitrail.Race.y.Race.13k.Santa.Teresa.Santa.Teresa.Race.13k/2026/115308
- https://tracedetrail.fr/en/event/tiquitrail-race-y-santa-teresa-race-2026
- https://www.finishers.com/pt/d/america-do-sul/venezuela
- https://www.avaibooksports.com/inscripcion/4-horas-por-venezuela/inscripcion_datos/?lang=en
- robots.txt de my-chips.com, ticketmundo.com, ticketplate.com, ahotu.com, hyrox.com, fva.org.ve
