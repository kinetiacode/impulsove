# RutaVE by Kinetia

Calendario neutral del deporte en Venezuela: carreras, béisbol, fútbol, baloncesto, voleibol, tenis, pádel,
combate y más, además de grupos recurrentes gratuitos (run clubs, pichangas, cancha libre).
App móvil (Expo) + web pública (Next.js) + backend (Supabase). No procesamos inscripciones ni pagos:
cada evento lleva al enlace oficial del organizador.

Reglas de producto y arquitectura: [CLAUDE.md](CLAUDE.md).

```
apps/mobile      App Expo SDK 58 (React Native, Expo Router)
apps/web         Next.js 16 — landing, /e/[slug] (Open Graph), /privacidad
packages/shared  Tipos, Zod, tokens de diseño, formateadores (fuente única)
supabase/        Migraciones (Postgres + PostGIS + RLS), seed y Edge Function de ingesta
design/          Referencias (Stitch, escaneo de competencia, fuentes de ingesta)
```

## Estado actual

| Área | Estado |
|---|---|
| Base de datos (5 migraciones, RLS, seed) | ✅ validada en local (`pnpm db:check`) · ⏳ sin proyecto Supabase creado |
| App móvil (8 pantallas, 18 deportes) | ✅ compila (`expo export`) · ⏳ no probada en teléfono real |
| Web (landing, ficha, privacidad, OG) | ✅ build de producción OK · ⏳ sin desplegar |
| Ingesta diaria (Hipereventos, Retos VE) | ✅ tests con fixtures · ⏳ sin desplegar |

## Lo que falta (checklist)

### Para poder probar con datos reales
- [ ] Crear el proyecto en [Supabase](https://supabase.com) y aplicar migraciones + seed (ver *Base de datos*).
- [ ] Copiar `apps/mobile/.env.example` → `apps/mobile/.env.local` y `apps/web/.env.example` → `apps/web/.env.local` con la URL y la `anon key`.

### Para publicar la web
- [ ] Desplegar `apps/web` (ver *Desplegar la web*) y comprar/apuntar el dominio (`NEXT_PUBLIC_SITE_URL`, hoy `rutave.app` es un valor por defecto no verificado).
- [ ] `NEXT_PUBLIC_CONTACT_EMAIL` (correo de privacidad). Sin él, `/privacidad` enlaza a kinetiacode.com.
- [ ] Opcional: `RESEND_API_KEY` + dominio verificado en Resend para el correo de bienvenida.
- [ ] Revisar con un abogado el texto de `/privacidad` antes del lanzamiento.

### Para publicar la app en tiendas
- [ ] Cuenta de Expo y proyecto EAS: `npx eas-cli login` + `npx eas-cli init` → `EAS_PROJECT_ID` (necesario para push).
- [ ] Icono, splash y capturas propias (hoy son los de la plantilla de Expo).
- [ ] API key de Google Maps para Android (`GOOGLE_MAPS_ANDROID_API_KEY`).
- [ ] Cuenta de Google Play (US$25, prueba cerrada: 12 testers / 14 días) y de Apple Developer (US$99/año).
- [ ] Probar todo en un *development build* real: mapa nativo, calendario, push, vibración, blur de iOS.
- [ ] Sentry y PostHog (`EXPO_PUBLIC_SENTRY_DSN`, `EXPO_PUBLIC_POSTHOG_KEY`): las variables existen pero **no están integrados** todavía.
- [ ] Sustituir el `__DEV__` de `/design-system` y comprobar que ninguna pantalla muestra "demo" en producción.

### Contenido y datos
- [ ] **Verificar con cada organizador** las fechas, precios y enlaces del `seed.sql` (son ilustrativos salvo las sedes).
- [ ] **Cargar los calendarios oficiales** de LVBP, Liga FUTVE y Superliga de Baloncesto (el seed trae partidos de ejemplo con equipos y estadios reales, pero fechas inventadas). Idea: adaptador de ingesta por liga o carga manual.
- [ ] Enlaces de **entradas** de cada liga/estadio (hoy vacíos: la app oculta el botón en vez de mostrar uno roto).
- [ ] Decidir si entran **resultados y tablas de posiciones** (hoy fuera de alcance; requeriría una fuente de datos deportivos).
- [ ] Tabla de equipos con escudo/logo (hoy `home_team` y `away_team` son texto).
- [ ] Ampliar la ingesta diaria (hoy solo Hipereventos y Retos Venezuela, o sea solo carreras) a ligas y federaciones de otros deportes.
- [ ] Desplegar la Edge Function `ingest` y revisar la cola de candidatos a mano antes de publicar (ver `supabase/functions/ingest/README.md`).
- [ ] Panel mínimo para aprobar `submissions` e `ingest_candidates` (hoy se hace desde el dashboard de Supabase).
- [ ] Subir portadas WebP (< 150 KB) a Supabase Storage para los eventos principales.

## Requisitos
- Node ≥ 20.19 · pnpm 11

```bash
pnpm install
pnpm typecheck     # TypeScript estricto en todo el monorepo
pnpm test          # tests de @rutave/shared
pnpm db:check      # migraciones + seed en Postgres/PostGIS embebido (PGlite), valida RLS
pnpm test:ingest   # tests de los lectores de la ingesta
pnpm dev:web       # web en http://localhost:3000
```

## Variables de entorno
- `apps/mobile/.env.local`: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_WEB_URL`; en build: `EAS_PROJECT_ID`, `GOOGLE_MAPS_ANDROID_API_KEY`.
- `apps/web/.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`, `RESEND_API_KEY`/`RESEND_FROM`, `NEXT_PUBLIC_PLAY_STORE_URL`, `NEXT_PUBLIC_APP_STORE_URL`.
- **Sin Supabase** ambas apps usan en *desarrollo* un modo demo con el seed (`node scripts/export-demo-data.mjs` lo regenera). En producción nunca se activa.

## Base de datos (Supabase)
1. Crea un proyecto en Supabase y enlázalo: `npx supabase link --project-ref <ref>`.
2. Aplica las migraciones: `npx supabase db push`.
3. Carga datos de desarrollo: pega `supabase/seed.sql` en el SQL Editor (o `npx supabase db reset` en local).
4. Copia la URL y la `anon key` (Project Settings → API) a los `.env.local`.

**Al crear tablas nuevas**: Supabase concede privilegios por defecto a `anon`; añade
`revoke all ... from anon, authenticated` + `enable row level security` y políticas explícitas.

## Probar en Expo Go (lo más rápido)

1. Instala **Expo Go** en tu teléfono (Play Store / App Store). Debe ser una versión que soporte **SDK 58**.
2. En la PC y en el teléfono, usa la **misma red Wi-Fi**.
3. Desde la raíz del repo:
   ```bash
   pnpm install
   pnpm --filter @rutave/mobile exec expo start
   ```
4. Escanea el QR (Android: desde Expo Go · iPhone: desde la cámara). Si la red bloquea la conexión: `expo start --tunnel`.
5. Sin `.env.local` verás la etiqueta **· demo** junto al logo: son los datos del seed. Con `.env.local` usa Supabase real.

**Qué funciona y qué no en Expo Go**

| Función | Expo Go |
|---|---|
| Onboarding, feed, filtros, ficha, Run Clubs, Mis Eventos, Ajustes, reportes | ✅ |
| WhatsApp, Maps/Waze, Instagram, enlaces de inscripción | ✅ |
| Mapa | ✅ (Google Maps en Android; Apple Maps en iPhone) |
| Guardar en calendario | ⚠️ abre Google Calendar (el calendario nativo de SDK 58 no existe en Expo Go) |
| Notificaciones push | ❌ Android las quitó de Expo Go; en iPhone falta `EAS_PROJECT_ID`. Usa un development build |
| Blur de iOS, estilo de mapa oscuro en Android | ⚠️ parcial; se ve completo en development build |

**Development build** (para probar push, calendario nativo y mapa con estilo propio):
```bash
cd apps/mobile
npx eas-cli login
npx eas-cli init
npx eas-cli build --profile development --platform android   # instala el .apk resultante
npx expo start --dev-client
```
(Requiere crear `eas.json` con un perfil `development` de `developmentClient: true`; `eas init` ofrece generarlo.)

## Desplegar la web (`apps/web`)

**Opción A — Vercel (recomendada, es lo más simple para Next 16)**
1. Importa `kinetiacode/rutave` en Vercel.
2. *Root Directory*: `apps/web`. Activa *Include source files outside of the Root Directory* (usa `packages/shared`).
3. *Install Command*: `cd ../.. && pnpm install` · *Build Command*: `pnpm build`.
4. Añade las variables de `apps/web/.env.example`. Conecta el dominio.

**Opción B — Netlify / Cloudflare Pages / Railway:** mismo esquema (directorio `apps/web`, instalar desde la raíz). Next 16 con Cache Components necesita runtime Node (no export estático).

**Opción C — VPS con Docker/PM2:** `pnpm install && pnpm --filter @rutave/web build && pnpm --filter @rutave/web start` detrás de Nginx.

Tras desplegar, comprueba con [opengraph.xyz](https://www.opengraph.xyz) o pegando un enlace `/e/<slug>` en WhatsApp que la tarjeta se vea bien.

## Desplegar el backend (Supabase)
- **Migraciones:** `npx supabase db push` (ver arriba).
- **Ingesta diaria:** `npx supabase functions deploy ingest` y las migraciones `…_ingest.sql` / `…_ingest_cron.sql` (pg_cron 04:30 hora de Caracas). Detalles y secretos en `supabase/functions/ingest/README.md`.
- Alternativa: GitHub Actions con `schedule` que llame a la función.

## Publicar la app (tiendas)
```bash
cd apps/mobile
npx eas-cli build --platform android --profile production   # .aab para Google Play
npx eas-cli build --platform ios --profile production       # .ipa (no requiere Mac)
npx eas-cli submit --platform android
```
Google Play exige prueba cerrada con 12 testers durante 14 días antes de producción. Apple: sube a TestFlight primero.
En ambas fichas incluye el enlace a `https://<tu-dominio>/privacidad`.
