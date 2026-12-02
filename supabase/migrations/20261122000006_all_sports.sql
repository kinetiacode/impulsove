-- =============================================================================
-- RutaVE — Todos los deportes
--   · sports.category: agrupa deportes (resistencia, equipo, raqueta, combate, otros).
--   · events.format: 'race' (carrera/prueba individual), 'tournament' (torneo, copa, liga)
--                    o 'match' (partido con local y visitante).
--   · event_editions: home_team / away_team / round_label (jornada, fase) para partidos.
--     En un partido, event_races se reutiliza para las ENTRADAS (label = "General", "Palco",
--     price_usd = precio). En un torneo, para las CATEGORÍAS de inscripción por equipo.
--   · recurring_sessions.sport_id: los grupos recurrentes dejan de ser solo "run clubs"
--     (fútbol 5, cancha libre de baloncesto, voleibol de playa, pádel social…).
-- Fuera de alcance (a propósito): resultados, marcadores en vivo y tablas de posiciones.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Categorías de deporte
-- -----------------------------------------------------------------------------
alter table public.sports
  add column category text not null default 'otros'
  check (category in ('resistencia', 'equipo', 'raqueta', 'combate', 'otros'));

update public.sports set category = 'resistencia'
  where slug in ('running', 'trail', 'hyrox', 'ciclismo', 'triatlon', 'natacion', 'run-clubs');

-- -----------------------------------------------------------------------------
-- 2. Formato del evento y datos de partido
-- -----------------------------------------------------------------------------
alter table public.events
  add column format text not null default 'race'
  check (format in ('race', 'tournament', 'match'));

alter table public.events drop constraint events_surface_type_check;
alter table public.events add constraint events_surface_type_check
  check (surface_type in ('asfalto', 'trail', 'pista', 'indoor', 'aguas_abiertas', 'mixto', 'cesped', 'cancha', 'arena', 'estadio'));

alter table public.event_editions
  add column home_team   text check (char_length(home_team) <= 80),
  add column away_team   text check (char_length(away_team) <= 80),
  add column round_label text check (char_length(round_label) <= 80),
  add constraint event_editions_teams_chk check (
    (home_team is null and away_team is null) or (home_team is not null and away_team is not null)
  );

-- -----------------------------------------------------------------------------
-- 3. Grupos recurrentes de cualquier deporte
-- -----------------------------------------------------------------------------
alter table public.recurring_sessions
  add column sport_id uuid references public.sports (id);

update public.recurring_sessions
  set sport_id = (select id from public.sports where slug = 'run-clubs')
  where sport_id is null;

alter table public.recurring_sessions alter column sport_id set not null;
create index recurring_sessions_sport_idx on public.recurring_sessions (sport_id) where is_active;

-- -----------------------------------------------------------------------------
-- 4. Vistas de lectura (las columnas nuevas van AL FINAL: exigencia de CREATE OR REPLACE VIEW)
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
  coalesce(r.all_free, false)             as is_free,
  -- nuevas
  e.format,
  ed.home_team,
  ed.away_team,
  ed.round_label,
  s.category            as sport_category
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

-- Se mantiene el nombre `run_club_cards` por compatibilidad: ahora trae grupos de cualquier deporte.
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
  coalesce(o.is_verified, false) as organizer_verified,
  -- nuevas
  sp.slug     as sport_slug,
  sp.name     as sport_name,
  sp.color    as sport_color,
  sp.category as sport_category
from public.recurring_sessions rs
join public.sports sp on sp.id = rs.sport_id
left join public.organizers o on o.id = rs.organizer_id
where rs.is_active;

-- -----------------------------------------------------------------------------
-- 5. La búsqueda también encuentra equipos y jornada ("Leones", "Tiburones", "Jornada 12")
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
      or public.search_normalize(concat_ws(' ', c.title, c.city, c.state, c.venue_name, c.organizer_name, c.sport_name, c.home_team, c.away_team, c.round_label))
         like '%' || replace(replace(public.search_normalize(btrim(p_query)), '%', ''), '_', '') || '%'
    );
$$;
