-- =============================================================================
-- RutaVE — Row Level Security y privilegios
--   · SELECT público: catálogos, ediciones publicadas/canceladas, run clubs activos.
--   · INSERT público validado: click_events, submissions (columnas acotadas).
--   · push_tokens y waitlist_leads: solo vía RPC security definer.
--   · UPDATE/DELETE: solo service_role / dashboard.
-- =============================================================================

alter table public.sports             enable row level security;
alter table public.organizers         enable row level security;
alter table public.venues             enable row level security;
alter table public.events             enable row level security;
alter table public.event_editions     enable row level security;
alter table public.event_races        enable row level security;
alter table public.recurring_sessions enable row level security;
alter table public.push_tokens        enable row level security;
alter table public.submissions        enable row level security;
alter table public.waitlist_leads     enable row level security;
alter table public.click_events       enable row level security;

-- Partimos de cero: Supabase concede privilegios amplios por defecto a anon/authenticated.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

-- -----------------------------------------------------------------------------
-- Lectura pública
-- -----------------------------------------------------------------------------
grant select on
  public.sports,
  public.organizers,
  public.venues,
  public.events,
  public.event_editions,
  public.event_races,
  public.recurring_sessions,
  public.edition_cards,
  public.run_club_cards
to anon, authenticated;

create policy "sports: lectura pública" on public.sports
  for select to anon, authenticated using (true);

create policy "organizers: lectura pública" on public.organizers
  for select to anon, authenticated using (true);

create policy "venues: lectura pública" on public.venues
  for select to anon, authenticated using (true);

create policy "events: lectura pública" on public.events
  for select to anon, authenticated using (true);

create policy "event_editions: solo publicadas o canceladas" on public.event_editions
  for select to anon, authenticated using (status in ('published', 'cancelled'));

create policy "event_races: solo de ediciones visibles" on public.event_races
  for select to anon, authenticated using (
    exists (
      select 1 from public.event_editions ed
      where ed.id = event_races.edition_id
        and ed.status in ('published', 'cancelled')
    )
  );

create policy "recurring_sessions: solo activas" on public.recurring_sessions
  for select to anon, authenticated using (is_active);

-- -----------------------------------------------------------------------------
-- Inserción pública validada
-- -----------------------------------------------------------------------------
grant insert (edition_id, recurring_session_id, organizer_id, action, platform)
  on public.click_events to anon, authenticated;

create policy "click_events: insert anónimo con objetivo" on public.click_events
  for insert to anon, authenticated
  with check (edition_id is not null or recurring_session_id is not null or organizer_id is not null);

grant insert (type, source, related_edition_id, related_session_id, payload, contact_info)
  on public.submissions to anon, authenticated;

create policy "submissions: insert anónimo pendiente" on public.submissions
  for insert to anon, authenticated
  with check (status = 'pending');

-- push_tokens / waitlist_leads: sin políticas para anon → acceso directo denegado.

-- -----------------------------------------------------------------------------
-- Funciones expuestas vía PostgREST (/rpc)
-- -----------------------------------------------------------------------------
grant execute on function public.caracas_today_start()                              to anon, authenticated;
grant execute on function public.distances_match_buckets(numeric[], text[])        to anon, authenticated;
grant execute on function public.search_normalize(text)                            to anon, authenticated;
grant execute on function public.filter_editions(text[], text[], text, text[], timestamptz, timestamptz, text, boolean)
  to anon, authenticated;
grant execute on function public.search_editions(text[], text[], text, text[], timestamptz, timestamptz, text, boolean, int, int)
  to anon, authenticated;
grant execute on function public.count_editions(text[], text[], text, text[], timestamptz, timestamptz, text, boolean)
  to anon, authenticated;
grant execute on function public.register_push_token(text, text, public.device_os, text[], text[], boolean)
  to anon, authenticated;
grant execute on function public.join_waitlist(text, public.device_os, text)
  to anon, authenticated;

-- Tipos enumerados utilizables por los clientes en RPCs.
grant usage on type public.device_os, public.click_action, public.submission_type to anon, authenticated;

-- service_role (backend / dashboard) mantiene acceso completo.
grant all on all tables    in schema public to service_role;
grant all on all functions in schema public to service_role;
