-- =============================================================================
-- Impulso VE — Bucket público de portadas (banner de cada evento)
--   Lectura pública; solo `service_role` escribe (la página de revisión sube desde el servidor).
--   Sin esquema `storage` (PGlite en `pnpm db:check`) la migración no hace nada.
-- =============================================================================
do $migration$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage no disponible: se omite el bucket de portadas';
    return;
  end if;

  execute $q$
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('covers', 'covers', true, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
    on conflict (id) do update
      set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types
  $q$;
end;
$migration$;
