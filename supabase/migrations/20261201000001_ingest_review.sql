-- =============================================================================
-- Impulso VE — Revisión de candidatos por enlace (correo del equipo)
--   · Cada candidato lleva un `review_token` (uuid aleatorio, no adivinable) que va en el enlace
--     del correo. El enlace SOLO abre una página con los datos; decidir exige pulsar un botón
--     (POST), así que escáneres de enlaces o vistas previas no aprueban nada.
--   · `ingest_approve_candidate` crea/actualiza evento + edición + modalidades (+ sede) y marca el
--     candidato como aprobado. `ingest_reject_candidate` lo descarta. Ambas son idempotentes:
--     si dos personas pulsan a la vez, la segunda ve el resultado de la primera.
--   · `notified_at` evita avisar dos veces del mismo candidato; vuelve a null si la fuente cambia.
--   · Solo service_role (Edge Function + servidor de la web). Nada de esto es público.
-- =============================================================================

alter table public.ingest_candidates
  add column review_token uuid not null default gen_random_uuid(),
  add column notified_at  timestamptz;

create unique index ingest_candidates_review_token_uq on public.ingest_candidates (review_token);
create index ingest_candidates_to_notify_idx on public.ingest_candidates (first_seen_at)
  where status = 'pending' and notified_at is null;

-- -----------------------------------------------------------------------------
-- 1. Upsert: igual que antes, pero un candidato que vuelve a 'pending' por cambios en la
--    fuente se vuelve a avisar (notified_at = null).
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
         notified_at = case when status = 'rejected' then notified_at else null end,
         last_seen_at = now()
   where id = v_existing.id;
  return 'updated';
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Slug a partir de un título (minúsculas, sin acentos, guiones).
-- -----------------------------------------------------------------------------
create or replace function public.ingest_slugify(p_text text)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    nullif(
      left(trim(both '-' from regexp_replace(public.search_normalize(p_text), '[^a-z0-9]+', '-', 'g')), 80),
      ''
    ),
    'evento'
  );
$$;

-- Primer slug libre en `public.<tabla>`: base, base-2, base-3…
create or replace function public.ingest_free_slug(p_table text, p_base text)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_slug text := p_base;
  v_n    int  := 1;
  v_taken boolean;
begin
  if p_table not in ('events', 'event_editions') then
    raise exception 'tabla no permitida: %', p_table;
  end if;
  loop
    execute format('select exists (select 1 from public.%I where slug = $1)', p_table) into v_taken using v_slug;
    exit when not v_taken;
    v_n := v_n + 1;
    v_slug := left(p_base, 75) || '-' || v_n;
  end loop;
  return v_slug;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Aprobar un candidato por su token.
--    Devuelve jsonb {result, slug?, created?}. result ∈
--      approved | already_approved | already_rejected | needs_sport | not_found | invalid
-- -----------------------------------------------------------------------------
create or replace function public.ingest_approve_candidate(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c            public.ingest_candidates%rowtype;
  v_title      text;
  v_starts     timestamptz;
  v_reg        text;
  v_sport_id   uuid;
  v_venue_id   uuid;
  v_event_id   uuid;
  v_edition_id uuid;
  v_slug       text;
  v_year       int;
  v_city       text;
  v_state      text;
  v_venue_name text;
  v_created    boolean := false;
begin
  select * into c from public.ingest_candidates where review_token = p_token for update;
  if not found then return jsonb_build_object('result', 'not_found'); end if;
  if c.status = 'approved' then
    return jsonb_build_object('result', 'already_approved', 'slug', (select slug from public.event_editions where id = c.matched_edition_id));
  end if;
  if c.status = 'rejected' then return jsonb_build_object('result', 'already_rejected'); end if;

  v_title  := nullif(btrim(c.payload ->> 'title'), '');
  v_reg    := nullif(btrim(c.payload ->> 'registration_url'), '');
  begin
    v_starts := (c.payload ->> 'starts_at')::timestamptz;
  exception when others then
    v_starts := null;
  end;
  if v_title is null or v_starts is null or (v_reg is not null and v_reg !~ '^https?://') then
    return jsonb_build_object('result', 'invalid');
  end if;
  v_year := extract(year from v_starts at time zone 'America/Caracas')::int;

  if c.matched_edition_id is not null then
    -- Ya existe: se actualiza con lo que dice la fuente y se vuelve a verificar.
    v_edition_id := c.matched_edition_id;
    update public.event_editions
       set title = v_title,
           starts_at = v_starts,
           registration_url = coalesce(v_reg, registration_url),
           status = case when status in ('draft', 'cancelled') then 'published'::public.edition_status else status end,
           last_verified_at = now()
     where id = v_edition_id
    returning slug into v_slug;
    delete from public.event_races where edition_id = v_edition_id;
  else
    select id into v_sport_id from public.sports where slug = c.payload ->> 'sport_guess';
    if v_sport_id is null then return jsonb_build_object('result', 'needs_sport'); end if;

    v_city := nullif(btrim(c.payload ->> 'city'), '');
    v_state := nullif(btrim(c.payload ->> 'state'), '');
    v_venue_name := coalesce(nullif(btrim(c.payload ->> 'venue_name'), ''), v_city);
    if v_city is not null and v_state is not null and v_venue_name is not null then
      select id into v_venue_id from public.venues where name = v_venue_name and city = v_city limit 1;
      if v_venue_id is null then
        insert into public.venues (name, city, state) values (v_venue_name, v_city, v_state) returning id into v_venue_id;
      end if;
    end if;

    insert into public.events (slug, title, sport_id)
    values (public.ingest_free_slug('events', public.ingest_slugify(v_title)), v_title, v_sport_id)
    returning id into v_event_id;

    v_slug := public.ingest_slugify(v_title);
    if v_slug !~ ('(^|-)' || v_year || '(-|$)') then v_slug := left(v_slug, 75) || '-' || v_year; end if;
    v_slug := public.ingest_free_slug('event_editions', v_slug);

    insert into public.event_editions (event_id, venue_id, slug, year, title, starts_at, registration_url, status, last_verified_at)
    values (v_event_id, v_venue_id, v_slug, v_year, v_title, v_starts, v_reg, 'published', now())
    returning id into v_edition_id;
    v_created := true;
  end if;

  insert into public.event_races (edition_id, label, distance_km, price_usd, is_free, sort_order)
  select v_edition_id,
         left(coalesce(nullif(btrim(r ->> 'label'), ''), 'General'), 80),
         nullif(r ->> 'distance_km', '')::numeric,
         case when coalesce((r ->> 'is_free')::boolean, false) then null else nullif(r ->> 'price_usd', '')::numeric end,
         coalesce((r ->> 'is_free')::boolean, false),
         (ord - 1)::int
  from jsonb_array_elements(case when jsonb_typeof(c.payload -> 'races') = 'array' then c.payload -> 'races' else '[]'::jsonb end)
       with ordinality as t(r, ord);

  update public.ingest_candidates
     set status = 'approved', reviewed_at = now(), matched_edition_id = v_edition_id
   where id = c.id;

  return jsonb_build_object('result', 'approved', 'slug', v_slug, 'created', v_created);
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. Rechazar (descartar) un candidato por su token. Lo rechazado no vuelve aunque la fuente cambie.
-- -----------------------------------------------------------------------------
create or replace function public.ingest_reject_candidate(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.ingest_candidates%rowtype;
begin
  select * into c from public.ingest_candidates where review_token = p_token for update;
  if not found then return jsonb_build_object('result', 'not_found'); end if;
  if c.status = 'approved' then return jsonb_build_object('result', 'already_approved'); end if;
  if c.status = 'rejected' then return jsonb_build_object('result', 'already_rejected'); end if;
  update public.ingest_candidates set status = 'rejected', reviewed_at = now() where id = c.id;
  return jsonb_build_object('result', 'rejected');
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Privilegios: solo service_role.
-- -----------------------------------------------------------------------------
revoke all on function public.ingest_slugify(text) from anon, authenticated, public;
revoke all on function public.ingest_free_slug(text, text) from anon, authenticated, public;
revoke all on function public.ingest_approve_candidate(uuid) from anon, authenticated, public;
revoke all on function public.ingest_reject_candidate(uuid) from anon, authenticated, public;
revoke all on function public.ingest_upsert_candidate(text, text, text, jsonb) from anon, authenticated, public;

grant execute on function public.ingest_slugify(text) to service_role;
grant execute on function public.ingest_free_slug(text, text) to service_role;
grant execute on function public.ingest_approve_candidate(uuid) to service_role;
grant execute on function public.ingest_reject_candidate(uuid) to service_role;
grant execute on function public.ingest_upsert_candidate(text, text, text, jsonb) to service_role;
