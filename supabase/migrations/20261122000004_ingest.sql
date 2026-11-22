-- =============================================================================
-- RutaVE — Ingesta diaria desde webs públicas de promotoras (cola de revisión)
--   · `ingest_sources`: una fila por web/adaptador (ver design/fuentes-ingesta.md).
--   · `ingest_candidates`: eventos detectados, normalizados, pendientes de revisión humana.
--   · Nada de esto se publica solo: aprobar un candidato es un paso manual en el dashboard.
--   · Sin acceso para anon/authenticated. Solo service_role (Edge Function `ingest` + dashboard).
-- =============================================================================

create type public.ingest_candidate_status as enum ('pending', 'approved', 'rejected', 'duplicate');

-- -----------------------------------------------------------------------------
-- 1. Fuentes
-- -----------------------------------------------------------------------------
create table public.ingest_sources (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name         text not null,
  url          text not null check (url ~ '^https://'),
  adapter      text not null check (adapter ~ '^[a-z0-9-]+$'),
  enabled      boolean not null default true,
  last_run_at  timestamptz,
  last_status  text check (char_length(last_status) <= 500),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger ingest_sources_updated_at before update on public.ingest_sources
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Candidatos (cola de revisión)
--    `source_url` identifica el evento en la fuente (único).
--    `content_hash` = SHA-256 del payload normalizado: si no cambia, solo se toca last_seen_at.
-- -----------------------------------------------------------------------------
create table public.ingest_candidates (
  id                  uuid primary key default gen_random_uuid(),
  source_id           uuid not null references public.ingest_sources (id) on delete cascade,
  source_url          text not null unique check (source_url ~ '^https?://'),
  content_hash        text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  payload             jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 16384),
  matched_edition_id  uuid references public.event_editions (id) on delete set null,
  status              public.ingest_candidate_status not null default 'pending',
  review_notes        text check (char_length(review_notes) <= 1000),
  reviewed_at         timestamptz,
  first_seen_at       timestamptz not null default now(),
  last_seen_at        timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index ingest_candidates_queue_idx on public.ingest_candidates (status, first_seen_at desc);
create index ingest_candidates_source_idx on public.ingest_candidates (source_id);
create index ingest_candidates_hash_idx on public.ingest_candidates (content_hash);
create index ingest_candidates_edition_idx on public.ingest_candidates (matched_edition_id);

create trigger ingest_candidates_updated_at before update on public.ingest_candidates
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Emparejamiento con ediciones ya cargadas (ayuda al revisor; no decide nada).
--    1º: misma URL oficial de inscripción. 2º: mismo día en Caracas + título parecido.
-- -----------------------------------------------------------------------------
create or replace function public.ingest_match_edition(p_payload jsonb)
returns uuid
language sql
stable
set search_path = ''
as $$
  with p as (
    select
      nullif(p_payload ->> 'registration_url', '') as url,
      (nullif(p_payload ->> 'starts_at', '')::timestamptz at time zone 'America/Caracas')::date as day,
      public.search_normalize(p_payload ->> 'title') as title
  )
  select ed.id
  from public.event_editions ed, p
  where ed.status <> 'archived'
    and (
      (p.url is not null and rtrim(ed.registration_url, '/') = rtrim(p.url, '/'))
      or (
        p.day is not null
        and char_length(p.title) >= 4
        and (ed.starts_at at time zone 'America/Caracas')::date = p.day
        and (
          public.search_normalize(ed.title) like '%' || p.title || '%'
          or p.title like '%' || public.search_normalize(ed.title) || '%'
        )
      )
    )
  order by (p.url is not null and rtrim(ed.registration_url, '/') = rtrim(p.url, '/')) desc, ed.starts_at
  limit 1;
$$;

-- -----------------------------------------------------------------------------
-- 4. Upsert de un candidato (lo llama la Edge Function con service_role).
--    · Nuevo y con hash ya visto en otra URL → 'duplicate'.
--    · Existente con el mismo hash → solo last_seen_at.
--    · Existente con hash distinto → se actualiza el payload y vuelve a 'pending'
--      (salvo 'rejected': lo rechazado sigue rechazado aunque la fuente cambie).
--    Devuelve 'inserted' | 'duplicate' | 'unchanged' | 'updated'.
-- -----------------------------------------------------------------------------
create or replace function public.ingest_upsert_candidate(
  p_source_slug  text,
  p_source_url   text,
  p_content_hash text,
  p_payload      jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source_id uuid;
  v_existing  public.ingest_candidates%rowtype;
  v_match     uuid;
  v_status    public.ingest_candidate_status;
begin
  select id into v_source_id from public.ingest_sources where slug = p_source_slug;
  if v_source_id is null then
    raise exception 'ingest source % not found', p_source_slug;
  end if;

  v_match := public.ingest_match_edition(p_payload);

  select * into v_existing from public.ingest_candidates where source_url = p_source_url for update;

  if not found then
    v_status := case
      when exists (select 1 from public.ingest_candidates where content_hash = p_content_hash) then 'duplicate'
      else 'pending'
    end;
    insert into public.ingest_candidates (source_id, source_url, content_hash, payload, matched_edition_id, status)
    values (v_source_id, p_source_url, p_content_hash, p_payload, v_match, v_status);
    return case when v_status = 'duplicate' then 'duplicate' else 'inserted' end;
  end if;

  if v_existing.content_hash = p_content_hash then
    update public.ingest_candidates
       set last_seen_at = now(),
           matched_edition_id = coalesce(matched_edition_id, v_match)
     where id = v_existing.id;
    return 'unchanged';
  end if;

  update public.ingest_candidates
     set content_hash = p_content_hash,
         payload = p_payload,
         matched_edition_id = coalesce(v_match, matched_edition_id),
         status = case when status = 'rejected' then status else 'pending'::public.ingest_candidate_status end,
         reviewed_at = case when status = 'rejected' then reviewed_at else null end,
         last_seen_at = now()
   where id = v_existing.id;
  return 'updated';
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Fuentes iniciales (solo las marcadas "apta" en design/fuentes-ingesta.md)
-- -----------------------------------------------------------------------------
insert into public.ingest_sources (slug, name, url, adapter) values
  ('hipereventos',   'Hipereventos',    'https://hipereventos.com/eventos',          'hipereventos'),
  ('retosvenezuela', 'Retos Venezuela', 'https://www.retosvenezuela.com/eventos/',   'retosvenezuela')
on conflict (slug) do nothing;

-- -----------------------------------------------------------------------------
-- 6. RLS y privilegios: cerrado para clientes, abierto solo a service_role
--    (Supabase concede por defecto privilegios a anon/authenticated en tablas nuevas).
-- -----------------------------------------------------------------------------
alter table public.ingest_sources    enable row level security;
alter table public.ingest_candidates enable row level security;
-- Sin políticas para anon/authenticated → acceso denegado aunque hubiera grants.

revoke all on public.ingest_sources, public.ingest_candidates from anon, authenticated, public;
revoke all on function public.ingest_match_edition(jsonb) from anon, authenticated, public;
revoke all on function public.ingest_upsert_candidate(text, text, text, jsonb) from anon, authenticated, public;

grant all on public.ingest_sources, public.ingest_candidates to service_role;
grant execute on function public.ingest_match_edition(jsonb) to service_role;
grant execute on function public.ingest_upsert_candidate(text, text, text, jsonb) to service_role;
