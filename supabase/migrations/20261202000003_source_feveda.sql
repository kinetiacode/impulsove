-- =============================================================================
-- Impulso VE — Fuente FEVEDA (natación y aguas abiertas)
--   Ver design/fuentes-ingesta.md. Como las demás: solo propone candidatos; nada se publica solo.
-- =============================================================================
insert into public.ingest_sources (slug, name, url, adapter)
values ('feveda', 'FEVEDA', 'https://feveda.org/resultados/', 'feveda')
on conflict (slug) do nothing;
