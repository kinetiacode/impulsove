<div align="center">

# Impulso VE

**El calendario neutral de eventos deportivos de Venezuela.**

Running · Trail · Funcional · Ciclismo · Triatlón · Natación · Run clubs — todos los organizadores, en un solo lugar.

[Web](https://impulso.kinetiacode.com) · [Reglas de producto](CLAUDE.md) · Hecho por [Kinetia](https://kinetiacode.com)

</div>

---

## ¿Qué es?

Impulso VE reúne los eventos deportivos del país en un directorio ordenado por fecha, con alertas
según tu ciudad y deportes, y un mensaje listo para compartir por WhatsApp. Cada evento lleva al
**enlace oficial de inscripción del organizador**: Impulso VE no procesa inscripciones ni pagos.

**Principios de producto**
- **Neutral:** un calendario para todas las promotoras, sin favoritos.
- **Sin login:** favoritos y preferencias viven en el dispositivo; las alertas usan un identificador anónimo.
- **Cero relleno:** nada de pestañas vacías, botones muertos ni textos de ejemplo.
- **Datos reales y verificados:** una ingesta diaria propone eventos y una persona del equipo aprueba cada uno.

## Arquitectura

```
apps/mobile      App Expo (React Native, Expo Router) — Android e iOS
apps/web         Next.js 16 — landing, ficha pública /e/[slug] con Open Graph, revisión, privacidad
packages/shared  Tipos, validación (Zod), tokens de diseño y formateadores: una sola fuente
supabase/        Migraciones (Postgres + PostGIS + RLS), seed y Edge Function de ingesta
design/          Referencias visuales, análisis de competencia y fuentes de datos
```

| Capa | Tecnología |
|---|---|
| App móvil | Expo SDK 58, React Native (Nueva Arquitectura), TanStack Query, Reanimated |
| Web | Next.js 16 (App Router), Tailwind CSS v4, desplegada en Cloudflare Workers (OpenNext) |
| Datos | Supabase: Postgres + PostGIS, Row Level Security, Edge Functions, pg_cron |
| Compartido | TypeScript estricto, Zod, tokens de diseño generados |
| Correo | Resend |

## Cómo entran los eventos

```
Hipereventos · Retos Venezuela ──┐
                                 ├─► cola de revisión ─► correo al equipo ─► Aprobar / Rechazar ─► web y app
"Publica tu evento" (web y app) ─┘
```

1. **Ingesta diaria** (04:30, hora de Caracas): una Edge Function lee fuentes públicas respetando `robots.txt`.
2. **Formulario «Publica tu evento»:** los organizadores envían el suyo; entra a la misma cola.
3. **Revisión humana:** el equipo recibe un correo con los datos y botones para aprobar o rechazar. Nada se publica solo.
4. **Publicación:** al aprobar, el evento aparece en la web y en la app.

Detalles y configuración en [`supabase/functions/ingest/README.md`](supabase/functions/ingest/README.md).

## Empezar en local

Requisitos: Node ≥ 20.19 y pnpm 11.

```bash
pnpm install
pnpm dev:web                              # web en http://localhost:3000
pnpm --filter @impulsove/mobile exec expo start   # app en Expo Go
```

Sin variables de Supabase, ambas apps arrancan en **modo demo** (solo en desarrollo) con los datos del seed.

```bash
pnpm typecheck     # TypeScript estricto en todo el monorepo
pnpm test          # pruebas de @impulsove/shared
pnpm test:ingest   # pruebas de la ingesta y del correo de revisión
pnpm db:check      # migraciones + seed en Postgres/PostGIS embebido; valida RLS
```

## Variables de entorno

| App | Variables |
|---|---|
| `apps/web` | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (solo servidor) |
| `apps/web` (opcionales) | `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_PLAY_STORE_URL`, `NEXT_PUBLIC_APP_STORE_URL`, `RESEND_API_KEY`, `RESEND_FROM` |
| `apps/mobile` | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_WEB_URL`; en build: `EAS_PROJECT_ID`, `GOOGLE_MAPS_ANDROID_API_KEY` |
| Edge Function `ingest` | `RESEND_API_KEY`, `RESEND_FROM`, `REVIEW_EMAIL_TO`, `REVIEW_BASE_URL`, `INGEST_CRON_SECRET` |

Ejemplos en `apps/*/.env.example`. **Nunca subas claves al repositorio.**

## Despliegue

**Base de datos y funciones (Supabase)**
```bash
npx supabase link --project-ref <ref>
npx supabase db push --remote                       # migraciones
npx supabase functions deploy ingest --no-verify-jwt
npx supabase secrets set RESEND_API_KEY=… RESEND_FROM="Impulso VE <avisos@tu-dominio>" REVIEW_EMAIL_TO=… REVIEW_BASE_URL=https://…
```
La programación diaria usa `pg_cron` con los secretos `project_url` e `ingest_service_key` en la bóveda (Vault) de Supabase.

**Web (Cloudflare Workers)**
- Build: `pnpm install --frozen-lockfile && pnpm --filter @impulsove/web run build:cf`
- Deploy: `npx wrangler deploy --config apps/web/wrangler.jsonc`
- Las variables `NEXT_PUBLIC_*` deben existir **en el build**; `SUPABASE_SERVICE_ROLE_KEY` va como *Secret* del Worker.

> La web no usa Cache Components: Cloudflare aún no los soporta. Las páginas leen datos en cada visita.

**App móvil (tiendas)**
```bash
cd apps/mobile
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
```
Las fichas de tienda deben enlazar a `/privacidad`. Google Play exige prueba cerrada (12 testers, 14 días).

## Estado del proyecto

| Área | Estado |
|---|---|
| Base de datos y RLS | En producción |
| Web pública (landing, ficha, privacidad, revisión) | En producción |
| Ingesta diaria + revisión por correo | En producción (Hipereventos, Retos Venezuela) |
| «Publica tu evento» con revisión | En producción |
| App móvil | Compila; pendiente de prueba en dispositivo y de las tiendas |

**Próximos pasos:** run clubs en la cola de revisión · build de desarrollo y pruebas en teléfono ·
notificaciones push (`EAS_PROJECT_ID`) · Sentry y PostHog · revisión legal del texto de `/privacidad`.

## Contribuir

Las reglas de producto y las convenciones de código están en [`CLAUDE.md`](CLAUDE.md).
Textos de interfaz en español de Venezuela; código y commits en inglés o español claro.
Antes de abrir un PR: `pnpm typecheck && pnpm test && pnpm test:ingest && pnpm db:check`.

---

<div align="center">

Diseñado y desarrollado por **[Kinetia](https://kinetiacode.com)** · Venezuela

</div>
