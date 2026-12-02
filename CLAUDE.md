# CLAUDE.md — RutaVE by Kinetia

Plataforma móvil **neutral** del deporte en Venezuela: **todos los deportes comunes** — carreras y
resistencia (running, trail, Hyrox, ciclismo, triatlón, natación), deportes de equipo (béisbol, fútbol,
baloncesto, voleibol, fútbol sala, softbol), raqueta (tenis, pádel), combate y otros — más grupos
recurrentes gratuitos (run clubs, pichangas, cancha libre). Directorio + calendario unificado con alertas
push y compartir por WhatsApp. Diseñada y desarrollada **by Kinetia** (https://kinetiacode.com).

Referencias de producto: `design/escaneo_competencia.md`. Base estructural de UI: `design/stitch/*/code.html`
(solo jerarquía de información — el acabado visual debe elevarse, ver §6).

## 1. Reglas de negocio innegociables

- **NO procesamos inscripciones ni pagos.** Todo CTA de inscripción abre el enlace oficial del
  organizador y registra el clic en `click_events` (fire-and-forget, nunca bloquea la UX).
- **Sin login obligatorio.** Favoritos y preferencias son local-first (AsyncStorage/MMKV).
  Push se registra por `device_id` anónimo.
- **Cero botones muertos, cero "Próximamente", cero pestañas vacías, cero Lorem Ipsum.**
  Todo lo que se renderiza funciona. (Rechazo inmediato en App Store / Play Store.)
- Orden cronológico estricto: próximos primero, pasados ocultos (`starts_at >= hoy` en
  `America/Caracas`).
- Flujo principal 100% nativo (nada de WebView para el feed — Guía 4.2 de Apple).

### Fuera de alcance v1 (NO construir)
Pasarelas de pago, inscripciones propias, cupos · login obligatorio · panel de organizadores
(v1.5) · resultados, rankings, chat, perfiles · scraping de Instagram · noticias/blog ·
IA/chatbot (v2).

## 2. Monorepo (pnpm workspaces, `nodeLinker: hoisted`)

```
apps/mobile      Expo + Expo Router + TanStack Query + Reanimated + expo-haptics + expo-blur
apps/web         Next.js (App Router) + Tailwind — landing, /publicar, /e/[slug] (OG), /privacidad
packages/shared  @rutave/shared — tipos DB, Zod, tokens de diseño, deportes/estados, formateadores,
                 mensaje de WhatsApp, deep links (Maps/Waze/Instagram)
supabase/        migrations/ (Postgres + PostGIS + RLS) y seed.sql
design/          Stitch (referencia) + escaneo de competencia
```

`@rutave/shared` se consume como **fuente TypeScript** (sin build): Metro lo resuelve directo y
Next lo compila con `transpilePackages`. Nunca importes `react`/`react-native` en `shared`.

Comandos: `pnpm typecheck` · `pnpm test` · `pnpm db:check` (valida migraciones+seed contra
Postgres/PostGIS en Docker).

## 3. Modelo de datos (ver `supabase/migrations/`)

| Tabla | Propósito |
|---|---|
| `sports` | slug, nombre, `color`, `icon`, orden |
| `organizers` | nombre, slug, instagram, web, whatsapp, `logo_url`, `is_verified` |
| `venues` | sede: ciudad, estado, dirección, `lat`/`lng` → `geom` (PostGIS, columna generada) |
| `events` | marca/serie (no se duplica año a año): deporte, organizador, superficie, `is_featured`, portada |
| `event_editions` | edición concreta: `year`, `title`, `starts_at` (timestamptz), `registration_url`, `status`, `last_verified_at` |
| `event_races` | modalidades por edición: `label`, `distance_km`, `price_usd`, `is_free`, `price_notes` |
| `recurring_sessions` | run clubs semanales: día, hora, punto de encuentro, ciudad/estado, lat/lng, IG, ritmo |
| `push_tokens` | token Expo anónimo + `cities[]` / `sports[]` |
| `submissions` | "Publica tu evento" (web) y "Reportar error / sugerir" (app) |
| `waitlist_leads` | email + `device_os` (`ios`/`android`) — decide inversión iOS |
| `click_events` | analítica B2B: `register_click`, `whatsapp_share`, `calendar_save`, `map_open`, `instagram_click` |

Lectura para clientes: vista **`edition_cards`** (una fila por edición publicada y vigente con
deporte, sede, organizador, distancias y precio mínimo ya resueltos) y RPCs:
`search_editions(...)`, `count_editions(...)` (conteo real para el CTA del bottom sheet),
`register_push_token(...)`, `join_waitlist(...)`.

### RLS
- `SELECT` público: catálogos + `event_editions` con `status='published'` + `recurring_sessions`
  activas.
- `INSERT` público validado: `click_events`, `submissions`. `waitlist_leads` y `push_tokens` solo
  vía RPC `security definer` (upsert seguro sin dar `UPDATE` a `anon`).
- `UPDATE`/`DELETE`: solo `service_role` / dashboard.

## 4. Flujos críticos
1. **Inscribirme / Más info:** `trackClick('register_click')` sin `await` → `Linking.openURL`.
2. **WhatsApp:** `buildWhatsAppShareMessage()` de shared → `https://wa.me/?text=` + `whatsapp_share`.
3. **Calendario:** `expo-calendar`, permiso solo al tocar; alarmas 48 h y 12 h antes → `calendar_save`.
4. **Mis Eventos:** array de `edition_id` local; cruza con `edition_cards` + caché offline;
   countdown con `getCountdown()`.
5. **Gama baja:** FlashList, `expo-image` con caché en disco, paginación de 20, imágenes WebP < 150 KB.

## 5. Tiendas
Textos de permisos claros en `app.json`, link visible a `/privacidad` en Ajustes y fichas de tienda,
sin links rotos ni vistas placeholder.

## 6. Dirección visual
Tokens en `packages/shared/src/tokens.ts` (fuente única — modo oscuro deportivo por defecto,
tema claro disponible desde Ajustes). Fondo `#0D0F12`, superficie `#171A1F`, elevada `#20242B`,
primario `#FF5A1F`, lima `#C8F135` (run clubs / gratis), ámbar `#FFB020` (destacado).
Tipografías: Plus Jakarta Sans (títulos), Instrument Sans (cuerpo), Red Hat Mono (números
tabulares: fechas, distancias, precios, countdown). Bordes 1px sutiles, scrims sobre fotos, glow
radial del primario al 10–15 %, headers/tab bar translúcidos, animaciones spring + haptics,
skeletons con shimmer (nunca spinners genéricos).

Convenciones: TypeScript estricto, textos de UI en español de Venezuela, código en inglés.

### Implementación del design system (Fase 2)
- **Mobile (Expo SDK 58, RN 0.88, Nueva Arquitectura):** rutas en `apps/mobile/src/app`, componentes en
  `src/components/ui` (Text, Button, Chip, Badge, Surface, Skeleton, Glass, AmbientGlow, SportCover,
  CountdownDisplay, IconButton, SectionHeader, EmptyState). Estilos con `StyleSheet` + `useStyles(theme)`;
  nunca pasar `fontWeight` con fuentes custom (cada peso es una familia: `fontFamilyFor`).
  Toda superficie táctil usa `PressableScale` (spring + háptico). Glass: blur nativo en iOS, vidrio
  sólido translúcido en Android (el blur real en SDK 58 exige `BlurTargetView` y es caro en gama baja).
  Antes de usar una API de Expo, revisar la doc versionada v58 (ver `apps/mobile/AGENTS.md`).
- **Web (Next 16, Cache Components + Partial Prefetching, Tailwind v4):** `src/styles/tokens.css` se
  genera desde `packages/shared/src/tokens.ts` (`node scripts/gen-tokens.mjs`, corre en predev/prebuild).
  En Server Components no leer `new Date()`; la hora viva va en cliente vía `useNow()`.
  Iconos de deporte con `<SportGlyph>` (switch estático, regla `react-hooks/static-components`).
  Leer `node_modules/next/dist/docs/` antes de usar APIs de Next (ver `apps/web/AGENTS.md`).
- **Arte generativo de portadas** (`packages/shared/src/art.ts`): determinista por slug, idéntico en app y web.
- `/design-system` en la app móvil es un catálogo **solo de desarrollo** (protegido por `__DEV__`).
- Referencias visuales: `design/referencias-visuales.md`.

### App móvil (Fase 3)
- **Datos:** `apps/mobile/src/data` — `DataSource` con dos implementaciones: `supabaseSource` (RPCs
  `search_editions`/`count_editions`, vistas, inserts) y `demoSource` (solo `__DEV__` sin variables de
  Supabase; usa `demo-data.json`, generado con `node scripts/export-demo-data.mjs` desde el seed).
  Hooks TanStack en `queries.ts`; caché persistida en AsyncStorage (offline-first, 7 días).
- **Estado local:** `state/preferences` (onboarding, ciudad, deportes, push), `state/favorites`
  (IDs + copia de la tarjeta para offline), `state/filters` (compartido Explorar ↔ sheet ↔ Mapa).
- **Acciones nativas:** `lib/actions.ts` (inscripción con tracking, WhatsApp, Maps/Waze, Instagram,
  calendario con la API nueva de `expo-calendar` SDK 58: `requestCalendarPermissions` +
  `getDefaultCalendarSync` en iOS / calendario primario editable en Android). `lib/push.ts` requiere
  `EAS_PROJECT_ID` para obtener el token.
- Nunca anidar botones: acciones secundarias de una tarjeta van como hermanas, no dentro del Pressable.
- `react-native-maps` no existe en web: componentes de mapa tienen variante `.web.tsx` (solo preview).

### Web pública (Fase 4)
- Rutas: `/` (landing + waitlist + "Publica tu evento"), `/e/[slug]` (ficha SSR con Open Graph dinámico
  `opengraph-image.tsx` y JSON-LD `SportsEvent`), `/go/[slug]?a=register|whatsapp|calendar|maps|instagram`
  (registra `click_events` con plataforma `web` y redirige; máx. 1,5 s de espera), `/privacidad`.
- Lecturas en `src/lib/data.ts` con `'use cache'` + `cacheLife('hours')` + `cacheTag('editions')`.
  Sin Supabase: modo demo solo en `next dev`; en producción las secciones de datos se ocultan.
- `/e/[slug]`: `await params` dentro de `<Suspense>` (App Shell + ISR). `generateStaticParams` nunca vacío
  (Cache Components lo exige): devuelve `__sin-datos__` si no hay datos y la página hace `notFound()`.
- Nada que dependa de la hora en Server Components: `CountdownLabel`, `Countdown` y `VerifiedLabel` son
  de cliente con `useNow()`.
- Server Actions en `src/app/actions.ts`: Zod compartido + honeypot `website` + devuelven `values` en error
  (React 19 resetea el form tras una action).
- Fuentes de la imagen OG en `src/assets/fonts` (OFL, licencias incluidas).

### Todos los deportes (alcance ampliado)
- **18 deportes en 5 categorías** (`resistencia`, `equipo`, `raqueta`, `combate`, `otros`): fuente única en
  `packages/shared/src/sports.ts` + tabla `sports` (migración `…000006_all_sports.sql`). Para añadir un
  deporte: fila en `seed.sql`, entrada en `SPORTS`, y su icono en `SportIcon` de **app y web** (los dos
  tienen un switch/mapa propio por nombre de icono lucide).
- **Formato del evento** (`events.format`): `race` (distancias), `tournament` (categorías con inscripción por
  equipo) y `match` (partido: `home_team`, `away_team`, `round_label`; `event_races` = **entradas**).
  Textos y botón principal salen de `packages/shared/src/event-format.ts`. Un partido es una *edición* de la
  competición (el `event` es la liga, p. ej. LVBP).
- **Grupos**: `recurring_sessions.sport_id` (la vista sigue llamándose `run_club_cards` por compatibilidad).
  La pestaña ahora es **Grupos** (ruta `/grupos`), con filtro por deporte.
- Explorar: fila de categorías + chips de deportes; el filtro `category` de `EventFilters` se traduce a
  `p_sports` en `toRpcArgs` (sin cambios en las funciones SQL).
- **Sigue fuera de alcance**: resultados, marcadores en vivo y tablas de posiciones. Los calendarios de
  ligas (LVBP, FUTVE, SPB) del seed son **ilustrativos**: hay que cargar el fixture oficial.
- Subir `buster` del caché persistido (`apps/mobile/src/app/_layout.tsx`) cuando cambie la forma de los datos.
