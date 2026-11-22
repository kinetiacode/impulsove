# Edge Function `ingest`

Ingesta **diaria** de eventos desde webs públicas de promotoras → cola de revisión
`ingest_candidates`. **Nunca publica**: aprobar un candidato y crear/actualizar la edición es un
paso humano. Fuentes y criterios: [`design/fuentes-ingesta.md`](../../../design/fuentes-ingesta.md).

```
index.ts                 Deno.serve: auth + runIngest (único archivo que usa APIs de Deno)
lib/http.ts              PoliteFetcher: UA "RutaVE-bot/1.0", robots.txt, ≤ 1 req/s por dominio, timeout
lib/robots.ts            Parser RFC 9309 (grupos, Allow/Disallow, * y $)
lib/normalize.ts         Fechas en America/Caracas, distancias, USD, deporte/ciudad sugeridos, hash SHA-256
lib/run.ts               Recorre fuentes habilitadas, hashea y llama a ingest_upsert_candidate
lib/db.ts                PostgREST con la clave de servicio (sin dependencias)
adapters/hipereventos.ts JSON Inertia (`data-page`) del listado + fichas
adapters/retosvenezuela.ts Calendario por pestañas + banners con `data-end-date` + fichas WooCommerce
fixtures/                HTML real reducido (2026-11-22) para tests sin red
ingest.test.ts           node:test (también corre con `deno test --allow-read`)
```

## Formato normalizado (`payload`)

`title`, `sport_guess`, `starts_at` (ISO con `-04:00`), `date_local`, `time_local`,
`venue_name`, `city`, `state`, `races[] {label, distance_km, price_usd, is_free}`,
`price_min_usd`, `registration_url` (enlace oficial), `source_url`, `source`, `external_id`.
Ver `lib/types.ts`.

## Deduplicación y estados

`ingest_upsert_candidate(source, source_url, hash, payload)`:

| Caso | Resultado |
|---|---|
| URL nueva | `pending` (o `duplicate` si el mismo contenido ya existe en otra URL) |
| URL conocida, mismo hash | solo `last_seen_at` |
| URL conocida, hash distinto | payload actualizado y vuelve a `pending` (un `rejected` sigue rechazado) |

`matched_edition_id` se rellena si ya hay una edición con la misma URL de inscripción o mismo día
y título parecido — es una pista para el revisor.

## Probar en local

```bash
pnpm test:ingest        # Node ≥ 22.18 (TypeScript nativo); sin red
pnpm typecheck:ingest
pnpm db:check           # migraciones + aserciones RLS de ingest_*
```

## Desplegar

```bash
supabase functions deploy ingest --no-verify-jwt   # la función valida el Bearer por su cuenta
```

La función acepta `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` o, si se define,
`INGEST_CRON_SECRET` (`supabase secrets set INGEST_CRON_SECRET=…`).

### Programación con pg_cron (por defecto)

La migración `20261122000005_ingest_cron.sql` programa `rutave-ingest-daily` a las **08:30 UTC =
04:30 en Caracas**. Antes, crear los secretos en Vault (una vez, desde el SQL editor):

```sql
select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
select vault.create_secret('<service_role key o INGEST_CRON_SECRET>', 'ingest_service_key');
```

Revisar ejecuciones: `select * from cron.job_run_details order by start_time desc limit 10;`
y `select slug, last_run_at, last_status from ingest_sources;`.

### Alternativa: GitHub Actions

Si no se quiere pg_cron, crear `.github/workflows/ingest.yml` (no incluido para no duplicar la
ejecución) y desactivar el job con `select cron.unschedule('rutave-ingest-daily');`:

```yaml
name: Ingesta diaria
on:
  schedule: [{ cron: '30 8 * * *' }]   # 04:30 America/Caracas
  workflow_dispatch: {}
jobs:
  ingest:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS -X POST "${{ secrets.SUPABASE_URL }}/functions/v1/ingest" \
            -H "Authorization: Bearer ${{ secrets.INGEST_CRON_SECRET }}" \
            -H "Content-Type: application/json" -d '{"trigger":"github"}'
```

## Revisar la cola

```sql
select id, payload->>'title' as title, payload->>'starts_at' as starts_at,
       payload->>'registration_url' as url, matched_edition_id, status
from ingest_candidates where status = 'pending' order by (payload->>'starts_at');

update ingest_candidates set status = 'approved', reviewed_at = now() where id = '…';
```

Aprobar **no** crea la edición: el revisor la carga/actualiza en `events` / `event_editions` /
`event_races` verificando los datos en la web oficial.

## Añadir una fuente

1. Documentarla en `design/fuentes-ingesta.md` (robots.txt + términos) y marcarla "apta".
2. Guardar HTML de muestra en `fixtures/`, escribir `adapters/<slug>.ts` con parsers puros y tests.
3. Registrar en `adapters/index.ts` e insertar la fila en `ingest_sources` con una migración nueva.
4. Para desactivar una fuente (p. ej. si el organizador lo pide): `update ingest_sources set enabled = false where slug = '…'`.
