-- =============================================================================
-- RutaVE — Programación diaria de la ingesta (pg_cron + pg_net)
--   Todos los días a las 04:30 hora de Venezuela (America/Caracas = UTC-4, sin DST)
--   → 08:30 UTC (pg_cron trabaja en UTC por defecto en Supabase).
--
--   Requisitos en el proyecto (una sola vez, desde el SQL editor; NO se versionan secretos):
--     select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--     select vault.create_secret('<service_role key o secret key>',   'ingest_service_key');
--
--   Si pg_cron/pg_net no existen (p. ej. PGlite en `pnpm db:check`), la migración no hace nada.
--   Alternativa sin pg_cron: `.github/workflows` con `curl` (ver supabase/functions/ingest/README.md).
-- =============================================================================

do $migration$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_available_extensions where name = 'pg_net') then
    raise notice 'pg_cron/pg_net no disponibles: se omite la programación de la ingesta';
    return;
  end if;

  -- Esquemas recomendados por Supabase (las funciones quedan en `cron.*` y `net.*`).
  execute 'create extension if not exists pg_cron with schema pg_catalog';
  execute 'create extension if not exists pg_net with schema extensions';

  -- Idempotente: si ya existe el job, se reemplaza.
  perform cron.unschedule(jobid) from cron.job where jobname = 'rutave-ingest-daily';

  perform cron.schedule(
    'rutave-ingest-daily',
    '30 8 * * *',
    $job$
      select net.http_post(
        url     := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
                   || '/functions/v1/ingest',
        headers := jsonb_build_object(
          'Content-Type',  'application/json',
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'ingest_service_key')
        ),
        body    := jsonb_build_object('trigger', 'cron'),
        timeout_milliseconds := 300000
      );
    $job$
  );
end;
$migration$;
