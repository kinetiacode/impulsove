# Edge Function `ingest`

Ingesta **diaria** de eventos desde webs públicas de promotoras → cola de revisión
`ingest_candidates`. **Nunca publica**: aprobar un candidato y crear/actualizar la edición es un
paso humano (enlace del correo → botón Aprobar/Rechazar). Fuentes y criterios: [`design/fuentes-ingesta.md`](../../../design/fuentes-ingesta.md).

```
index.ts                 Deno.serve: auth + runIngest (único archivo que usa APIs de Deno)
lib/http.ts              PoliteFetcher: UA "ImpulsoVE-bot/1.0 (+<web>/bot)", robots.txt (también reglas para RutaVE-bot), ≤ 1 req/s por dominio, timeout
lib/robots.ts            Parser RFC 9309 (grupos, Allow/Disallow, * y $)
lib/normalize.ts         Fechas en America/Caracas, distancias, USD, deporte/ciudad sugeridos, hash SHA-256
lib/run.ts               Recorre fuentes habilitadas, hashea y llama a ingest_upsert_candidate
lib/db.ts                PostgREST con la clave de servicio (sin dependencias)
lib/notify.ts            Correo resumen (Resend) con enlaces de revisión; marca los candidatos avisados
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

## Revisar la cola: aviso por correo + aprobar/rechazar

Tras cada corrida la función envía **un correo resumen** al buzón del equipo con un enlace por evento
nuevo o cambiado (y avisa si alguna fuente falló). El enlace abre `/admin/revision/<token>` en la web:
muestra fecha, lugar, modalidades y el enlace oficial, y tiene dos botones, **Aprobar y publicar** y
**Rechazar**. Abrir el enlace nunca decide nada (solo el botón, por POST).

- **Aprobar** (`ingest_approve_candidate`): crea evento + edición + modalidades (+ sede si hay ciudad
  y estado) y la publica; si el candidato coincide con una edición existente, la **actualiza** y la
  re-verifica. Sin deporte reconocido o con fecha inválida no publica y lo avisa.
- **Rechazar** (`ingest_reject_candidate`): lo descarta para siempre aunque la fuente cambie.
- Ambas son idempotentes: si dos personas pulsan, la segunda ve el resultado de la primera.
- El token es un uuid aleatorio por candidato (`ingest_candidates.review_token`); quien tenga el correo
  puede decidir, así que el buzón debe ser el del equipo. Para invalidar un enlace:
  `update ingest_candidates set review_token = gen_random_uuid() where id = '…';`
- Cada candidato se avisa una sola vez (`notified_at`); si la fuente lo cambia, se avisa de nuevo.
  Máximo 25 por correo: el resto queda pendiente para el siguiente.

### Configuración

Secretos de la Edge Function (`supabase secrets set …`):

| Variable | Qué es |
|---|---|
| `RESEND_API_KEY` | Clave de Resend |
| `RESEND_FROM` | Remitente con dominio verificado en Resend, p. ej. `Impulso VE <avisos@tudominio>` |
| `REVIEW_EMAIL_TO` | Correo(s) del equipo, separados por coma |
| `REVIEW_BASE_URL` | URL pública de la web, p. ej. `https://impulsove.com` |

Si falta alguna, la ingesta funciona igual pero **no avisa** (queda registrado en los logs).
En la web (`apps/web`, solo servidor): `SUPABASE_SERVICE_ROLE_KEY` (sin prefijo `NEXT_PUBLIC_`) y
`NEXT_PUBLIC_SUPABASE_URL`. Sin la clave, la página de revisión muestra un aviso de configuración.

### Alternativa manual (dashboard de Supabase)

```sql
select id, payload->>'title' as title, payload->>'starts_at' as starts_at,
       payload->>'registration_url' as url, matched_edition_id, status
from ingest_candidates where status = 'pending' order by (payload->>'starts_at');

select ingest_approve_candidate(review_token) from ingest_candidates where id = '…';
select ingest_reject_candidate(review_token)  from ingest_candidates where id = '…';
```

Verifica siempre los datos en la web oficial antes de aprobar.

## Añadir una fuente

1. Documentarla en `design/fuentes-ingesta.md` (robots.txt + términos) y marcarla "apta".
2. Guardar HTML de muestra en `fixtures/`, escribir `adapters/<slug>.ts` con parsers puros y tests.
3. Registrar en `adapters/index.ts` e insertar la fila en `ingest_sources` con una migración nueva.
4. Para desactivar una fuente (p. ej. si el organizador lo pide): `update ingest_sources set enabled = false where slug = '…'`.
