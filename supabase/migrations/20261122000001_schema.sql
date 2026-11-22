-- =============================================================================
-- RutaVE by Kinetia — Esquema base
-- Postgres 15+ / Supabase · PostGIS
-- =============================================================================

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists unaccent with schema extensions;

-- -----------------------------------------------------------------------------
-- Tipos enumerados
-- -----------------------------------------------------------------------------
create type public.device_os as enum ('ios', 'android');
create type public.click_action as enum (
  'register_click',
  'whatsapp_share',
  'calendar_save',
  'map_open',
  'instagram_click'
);
create type public.edition_status as enum ('draft', 'published', 'cancelled', 'archived');
create type public.submission_type as enum ('new_event', 'new_club', 'error_report');
create type public.submission_status as enum ('pending', 'reviewed', 'approved', 'rejected');

-- -----------------------------------------------------------------------------
-- Utilidades
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Deportes
-- -----------------------------------------------------------------------------
create table public.sports (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  color       text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  icon        text,
  sort_order  int  not null default 0
);

-- -----------------------------------------------------------------------------
-- 2. Organizadores
-- -----------------------------------------------------------------------------
create table public.organizers (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  instagram_handle  text check (instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  website_url       text check (website_url ~ '^https?://'),
  whatsapp_phone    text check (whatsapp_phone ~ '^\+?[0-9]{10,15}$'),
  logo_url          text check (logo_url ~ '^https?://'),
  is_verified       boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger organizers_updated_at before update on public.organizers
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Sedes
-- -----------------------------------------------------------------------------
create table public.venues (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  city             text not null,
  state            text not null,
  address          text,
  lat              double precision check (lat between -90 and 90),
  lng              double precision check (lng between -180 and 180),
  geom             extensions.geography(Point, 4326) generated always as (
                     case when lat is not null and lng is not null
                       then extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography
                     end
                   ) stored,
  google_maps_url  text check (google_maps_url ~ '^https?://'),
  created_at       timestamptz not null default now()
);

create index venues_state_idx on public.venues (state);
create index venues_geom_idx on public.venues using gist (geom);

-- -----------------------------------------------------------------------------
-- 4. Eventos (marca / serie — no se duplica año a año)
-- -----------------------------------------------------------------------------
create table public.events (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title            text not null,
  description      text,
  sport_id         uuid not null references public.sports (id),
  organizer_id     uuid references public.organizers (id) on delete set null,
  surface_type     text check (surface_type in ('asfalto', 'trail', 'pista', 'indoor', 'aguas_abiertas', 'mixto')),
  is_featured      boolean not null default false,
  cover_image_url  text check (cover_image_url ~ '^https?://'),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index events_sport_idx on public.events (sport_id);
create index events_organizer_idx on public.events (organizer_id);

create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Ediciones concretas (fecha/año). `slug` es el que se comparte: /e/[slug]
-- -----------------------------------------------------------------------------
create table public.event_editions (
  id                uuid primary key default gen_random_uuid(),
  event_id          uuid not null references public.events (id) on delete cascade,
  venue_id          uuid references public.venues (id) on delete set null,
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  year              int  not null check (year between 2000 and 2100),
  title             text not null,
  starts_at         timestamptz not null,
  ends_at           timestamptz,
  registration_url  text check (registration_url ~ '^https?://'),
  cover_image_url   text check (cover_image_url ~ '^https?://'),
  status            public.edition_status not null default 'published',
  last_verified_at  timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint event_editions_dates_chk check (ends_at is null or ends_at >= starts_at),
  constraint event_editions_event_start_uq unique (event_id, starts_at)
);

create index event_editions_starts_idx on public.event_editions (starts_at)
  where status in ('published', 'cancelled');
create index event_editions_event_idx on public.event_editions (event_id);
create index event_editions_venue_idx on public.event_editions (venue_id);

create trigger event_editions_updated_at before update on public.event_editions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Modalidades (distancias + precios) por edición
-- -----------------------------------------------------------------------------
create table public.event_races (
  id           uuid primary key default gen_random_uuid(),
  edition_id   uuid not null references public.event_editions (id) on delete cascade,
  label        text not null,
  distance_km  numeric(6, 2) check (distance_km >= 0),
  price_usd    numeric(8, 2) check (price_usd >= 0),
  is_free      boolean not null default false,
  price_notes  text,
  sort_order   int not null default 0,
  constraint event_races_free_chk check (not is_free or coalesce(price_usd, 0) = 0)
);

create index event_races_edition_idx on public.event_races (edition_id);

-- -----------------------------------------------------------------------------
-- 7. Run Clubs (sesiones recurrentes semanales, gratuitas)
-- -----------------------------------------------------------------------------
create table public.recurring_sessions (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  organizer_id      uuid references public.organizers (id) on delete set null,
  title             text not null,
  description       text,
  day_of_week       smallint not null check (day_of_week between 0 and 6), -- 0=Dom … 6=Sáb
  start_time        time not null,
  meeting_point     text not null,
  city              text not null,
  state             text not null,
  lat               double precision check (lat between -90 and 90),
  lng               double precision check (lng between -180 and 180),
  geom              extensions.geography(Point, 4326) generated always as (
                      case when lat is not null and lng is not null
                        then extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography
                      end
                    ) stored,
  google_maps_url   text check (google_maps_url ~ '^https?://'),
  instagram_handle  text check (instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  pace_info         text,
  distance_label    text,
  is_active         boolean not null default true,
  last_verified_at  timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index recurring_sessions_day_idx on public.recurring_sessions (day_of_week) where is_active;
create index recurring_sessions_state_idx on public.recurring_sessions (state) where is_active;
create index recurring_sessions_geom_idx on public.recurring_sessions using gist (geom);

create trigger recurring_sessions_updated_at before update on public.recurring_sessions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Tokens push anónimos (sin login)
-- -----------------------------------------------------------------------------
create table public.push_tokens (
  id          uuid primary key default gen_random_uuid(),
  device_id   text not null unique check (char_length(device_id) between 8 and 128),
  token       text not null check (token ~ '^Expo(nent)?PushToken\[.+\]$'),
  platform    public.device_os not null,
  cities      text[] not null default '{}' check (cardinality(cities) <= 30),
  sports      text[] not null default '{}' check (cardinality(sports) <= 10),
  is_enabled  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index push_tokens_cities_idx on public.push_tokens using gin (cities) where is_enabled;
create index push_tokens_sports_idx on public.push_tokens using gin (sports) where is_enabled;

create trigger push_tokens_updated_at before update on public.push_tokens
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. Envíos públicos: "Publica tu evento" (web) y "Reportar error / sugerir" (app)
-- -----------------------------------------------------------------------------
create table public.submissions (
  id                  uuid primary key default gen_random_uuid(),
  type                public.submission_type not null,
  source              text not null default 'app' check (source in ('app', 'web')),
  related_edition_id  uuid references public.event_editions (id) on delete set null,
  related_session_id  uuid references public.recurring_sessions (id) on delete set null,
  payload             jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 16384),
  contact_info        text check (char_length(contact_info) <= 200),
  status              public.submission_status not null default 'pending',
  created_at          timestamptz not null default now()
);

create index submissions_status_idx on public.submissions (status, created_at desc);

-- -----------------------------------------------------------------------------
-- 10. Lista de espera (decide inversión iOS)
-- -----------------------------------------------------------------------------
create table public.waitlist_leads (
  id          uuid primary key default gen_random_uuid(),
  email       text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  device_os   public.device_os not null,
  city        text check (char_length(city) <= 80),
  created_at  timestamptz not null default now()
);

create unique index waitlist_leads_email_uq on public.waitlist_leads (lower(email));

-- -----------------------------------------------------------------------------
-- 11. Analítica B2B de clics
-- -----------------------------------------------------------------------------
create table public.click_events (
  id                    uuid primary key default gen_random_uuid(),
  edition_id            uuid references public.event_editions (id) on delete set null,
  recurring_session_id  uuid references public.recurring_sessions (id) on delete set null,
  organizer_id          uuid references public.organizers (id) on delete set null,
  action                public.click_action not null,
  platform              text check (platform in ('android', 'ios', 'web')),
  created_at            timestamptz not null default now()
  -- El "al menos un objetivo" se exige en la política de INSERT (no como CHECK) para que
  -- `on delete set null` no bloquee el borrado de ediciones con histórico de clics.
);

create index click_events_edition_idx on public.click_events (edition_id, created_at desc);
create index click_events_organizer_idx on public.click_events (organizer_id, created_at desc);
