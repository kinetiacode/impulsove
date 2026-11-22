-- =============================================================================
-- RutaVE — Modelos de lectura (vistas + RPCs) consumidos por mobile y web.
-- Todas las vistas usan security_invoker para que apliquen las políticas RLS.
-- =============================================================================

-- Inicio del día actual en hora de Venezuela (America/Caracas, UTC-4 sin DST).
create or replace function public.caracas_today_start()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (date_trunc('day', now() at time zone 'America/Caracas')) at time zone 'America/Caracas';
$$;

-- -----------------------------------------------------------------------------
-- Vista: una tarjeta por edición publicada o cancelada (las canceladas se muestran
-- solo a quien las tenga guardadas en "Mis Eventos"; el feed filtra 'published').
-- -----------------------------------------------------------------------------
create or replace view public.edition_cards
with (security_invoker = true)
as
select
  ed.id,
  ed.slug,
  ed.title,
  ed.year,
  ed.status,
  ed.starts_at,
  ed.ends_at,
  ed.registration_url,
  ed.last_verified_at,
  coalesce(ed.cover_image_url, e.cover_image_url) as cover_image_url,
  e.id                  as event_id,
  e.slug                as event_slug,
  e.description,
  e.surface_type,
  e.is_featured,
  s.slug                as sport_slug,
  s.name                as sport_name,
  s.color               as sport_color,
  o.id                  as organizer_id,
  o.name                as organizer_name,
  o.slug                as organizer_slug,
  o.instagram_handle    as organizer_instagram,
  o.website_url         as organizer_website,
  o.whatsapp_phone      as organizer_whatsapp,
  o.logo_url            as organizer_logo_url,
  coalesce(o.is_verified, false) as organizer_verified,
  v.id                  as venue_id,
  v.name                as venue_name,
  v.address             as venue_address,
  v.city,
  v.state,
  v.lat,
  v.lng,
  v.google_maps_url,
  coalesce(r.races, '[]'::jsonb)          as races,
  coalesce(r.distances, '{}'::numeric[])  as distances,
  r.min_price_usd,
  coalesce(r.all_free, false)             as is_free
from public.event_editions ed
join public.events e      on e.id = ed.event_id
join public.sports s      on s.id = e.sport_id
left join public.organizers o on o.id = e.organizer_id
left join public.venues v     on v.id = ed.venue_id
left join lateral (
  select
    jsonb_agg(
      jsonb_build_object(
        'id', er.id,
        'label', er.label,
        'distance_km', er.distance_km,
        'price_usd', er.price_usd,
        'is_free', er.is_free,
        'price_notes', er.price_notes
      )
      order by er.sort_order, er.distance_km nulls last
    ) as races,
    array_agg(er.distance_km order by er.distance_km) filter (where er.distance_km is not null) as distances,
    min(er.price_usd) filter (where not er.is_free and er.price_usd > 0) as min_price_usd,
    bool_and(er.is_free) as all_free
  from public.event_races er
  where er.edition_id = ed.id
) r on true
where ed.status in ('published', 'cancelled');

comment on view public.edition_cards is
  'Tarjeta desnormalizada por edición (published/cancelled) para feed, mapa, Mis Eventos y /e/[slug].';

-- -----------------------------------------------------------------------------
-- Vista: run clubs activos
-- -----------------------------------------------------------------------------
create or replace view public.run_club_cards
with (security_invoker = true)
as
select
  rs.id,
  rs.slug,
  rs.title,
  rs.description,
  rs.day_of_week,
  rs.start_time,
  rs.meeting_point,
  rs.city,
  rs.state,
  rs.lat,
  rs.lng,
  rs.google_maps_url,
  coalesce(rs.instagram_handle, o.instagram_handle) as instagram_handle,
  rs.pace_info,
  rs.distance_label,
  rs.last_verified_at,
  o.id   as organizer_id,
  o.name as organizer_name,
  coalesce(o.is_verified, false) as organizer_verified
from public.recurring_sessions rs
left join public.organizers o on o.id = rs.organizer_id
where rs.is_active;

-- -----------------------------------------------------------------------------
-- Buckets de distancia del bottom sheet de filtros.
--   '5k'     → ≤ 5 km
--   '10k'    → > 5 y ≤ 10 km
--   '15-21k' → > 10 y ≤ 21.1 km
--   '42k'    → > 21.1 y ≤ 42.2 km
--   'ultra'  → > 42.2 km
-- -----------------------------------------------------------------------------
create or replace function public.distances_match_buckets(p_distances numeric[], p_buckets text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select exists (
    select 1
    from unnest(p_distances) as d(km)
    cross join unnest(p_buckets) as b(bucket)
    where (b.bucket = '5k'     and d.km <= 5)
       or (b.bucket = '10k'    and d.km > 5    and d.km <= 10)
       or (b.bucket = '15-21k' and d.km > 10   and d.km <= 21.1)
       or (b.bucket = '42k'    and d.km > 21.1 and d.km <= 42.2)
       or (b.bucket = 'ultra'  and d.km > 42.2)
  );
$$;

-- Normaliza texto para búsqueda (minúsculas + sin acentos).
create or replace function public.search_normalize(p_text text)
returns text
language sql
stable
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(p_text, '')));
$$;

-- -----------------------------------------------------------------------------
-- Filtro común (feed + conteo del CTA "Ver N eventos").
-- Solo ediciones publicadas y vigentes (desde hoy en Caracas), orden ascendente.
-- -----------------------------------------------------------------------------
create or replace function public.filter_editions(
  p_sports        text[]      default null,
  p_states        text[]      default null,
  p_cost          text        default 'all',
  p_distances     text[]      default null,
  p_from          timestamptz default null,
  p_to            timestamptz default null,
  p_query         text        default null,
  p_featured_only boolean     default false
)
returns setof public.edition_cards
language sql
stable
security invoker
set search_path = ''
as $$
  select c.*
  from public.edition_cards c
  where c.status = 'published'
    and c.starts_at >= greatest(coalesce(p_from, public.caracas_today_start()), public.caracas_today_start())
    and (p_to is null or c.starts_at < p_to)
    and (coalesce(cardinality(p_sports), 0) = 0 or c.sport_slug = any (p_sports))
    and (coalesce(cardinality(p_states), 0) = 0 or c.state = any (p_states))
    and (
      coalesce(p_cost, 'all') = 'all'
      or (p_cost = 'free' and c.is_free)
      or (p_cost = 'paid' and not c.is_free)
    )
    and (coalesce(cardinality(p_distances), 0) = 0 or public.distances_match_buckets(c.distances, p_distances))
    and (not coalesce(p_featured_only, false) or c.is_featured)
    and (
      nullif(btrim(p_query), '') is null
      or public.search_normalize(concat_ws(' ', c.title, c.city, c.state, c.venue_name, c.organizer_name, c.sport_name))
         like '%' || replace(replace(public.search_normalize(btrim(p_query)), '%', ''), '_', '') || '%'
    );
$$;

create or replace function public.search_editions(
  p_sports        text[]      default null,
  p_states        text[]      default null,
  p_cost          text        default 'all',
  p_distances     text[]      default null,
  p_from          timestamptz default null,
  p_to            timestamptz default null,
  p_query         text        default null,
  p_featured_only boolean     default false,
  p_limit         int         default 20,
  p_offset        int         default 0
)
returns setof public.edition_cards
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.filter_editions(p_sports, p_states, p_cost, p_distances, p_from, p_to, p_query, p_featured_only)
  order by starts_at asc, id asc
  limit least(greatest(coalesce(p_limit, 20), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.count_editions(
  p_sports        text[]      default null,
  p_states        text[]      default null,
  p_cost          text        default 'all',
  p_distances     text[]      default null,
  p_from          timestamptz default null,
  p_to            timestamptz default null,
  p_query         text        default null,
  p_featured_only boolean     default false
)
returns int
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::int
  from public.filter_editions(p_sports, p_states, p_cost, p_distances, p_from, p_to, p_query, p_featured_only);
$$;

-- -----------------------------------------------------------------------------
-- Escrituras anónimas seguras (security definer, validan entrada).
-- -----------------------------------------------------------------------------

-- Upsert del token push por device_id, sin dar UPDATE sobre la tabla a `anon`.
create or replace function public.register_push_token(
  p_device_id  text,
  p_token      text,
  p_platform   public.device_os,
  p_cities     text[] default '{}',
  p_sports     text[] default '{}',
  p_is_enabled boolean default true
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sports text[];
begin
  if p_device_id is null or char_length(p_device_id) not between 8 and 128 then
    raise exception 'invalid device_id' using errcode = '22023';
  end if;

  -- Solo slugs de deporte existentes.
  select coalesce(array_agg(s.slug order by s.sort_order), '{}')
    into v_sports
  from public.sports s
  where s.slug = any (coalesce(p_sports, '{}'));

  insert into public.push_tokens as pt (device_id, token, platform, cities, sports, is_enabled)
  values (p_device_id, p_token, p_platform, coalesce(p_cities, '{}'), v_sports, coalesce(p_is_enabled, true))
  on conflict (device_id) do update
    set token      = excluded.token,
        platform   = excluded.platform,
        cities     = excluded.cities,
        sports     = excluded.sports,
        is_enabled = excluded.is_enabled;
end;
$$;

-- Alta en lista de espera. Devuelve true si es un correo nuevo, false si ya existía
-- (en ese caso actualiza SO/ciudad). No expone datos de otros leads.
create or replace function public.join_waitlist(
  p_email     text,
  p_device_os public.device_os,
  p_city      text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_inserted boolean;
begin
  insert into public.waitlist_leads as wl (email, device_os, city)
  values (lower(btrim(p_email)), p_device_os, nullif(btrim(p_city), ''))
  on conflict ((lower(email))) do update
    set device_os = excluded.device_os,
        city      = coalesce(excluded.city, wl.city)
  returning (xmax = 0) into v_inserted;

  return v_inserted;
end;
$$;
