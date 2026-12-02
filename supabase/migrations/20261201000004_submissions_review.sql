-- =============================================================================
-- Impulso VE — "Publica tu evento" entra a la misma cola de revisión que la ingesta
--   Un evento enviado desde la web o la app (submissions, type = new_event) se convierte en un
--   candidato pendiente (fuente "comunidad"). Así recibe el mismo correo con enlaces de
--   Aprobar / Rechazar y se publica con la misma función `ingest_approve_candidate`.
--   El trigger NUNCA debe romper el envío del formulario: cualquier error solo se registra.
-- =============================================================================

-- Fuente interna (deshabilitada: la ingesta diaria no la recorre; solo la alimenta el trigger).
insert into public.ingest_sources (slug, name, url, adapter, enabled)
values ('comunidad', 'Publica tu evento (comunidad)', 'https://impulso.kinetiacode.com', 'manual', false)
on conflict (slug) do nothing;

-- Convierte una publicación en candidato. Devuelve el resultado de `ingest_upsert_candidate`.
create or replace function public.submission_to_candidate(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s          public.submissions%rowtype;
  p          jsonb;
  v_time     text;
  v_dist     text;
  v_price    text;
  v_free     boolean;
  v_price_n  numeric;
  v_races    jsonb := '[]'::jsonb;
  m          text[];
  v_payload  jsonb;
begin
  select * into s from public.submissions where id = p_id;
  if not found or s.type <> 'new_event' then return 'skipped'; end if;
  p := s.payload;

  v_time  := coalesce(nullif(btrim(p ->> 'time'), ''), '07:00');
  v_dist  := coalesce(btrim(p ->> 'distances'), '');
  v_price := coalesce(btrim(p ->> 'price'), '');
  v_free  := v_price ~* '(gratis|gratuit|free|sin costo)';
  begin
    v_price_n := replace(substring(v_price from '(\d+(?:[.,]\d+)?)'), ',', '.')::numeric;
  exception when others then
    v_price_n := null;
  end;

  -- "5K, 10K, 21K" → una modalidad por distancia (el precio indicado aplica a todas).
  for m in select regexp_matches(v_dist, '(\d+(?:[.,]\d+)?)\s*(?:k|km)\y', 'gi') loop
    v_races := v_races || jsonb_build_array(jsonb_build_object(
      'label', m[1] || 'K',
      'distance_km', replace(m[1], ',', '.')::numeric,
      'price_usd', case when v_free then null else v_price_n end,
      'is_free', v_free));
  end loop;
  if jsonb_array_length(v_races) = 0 then
    v_races := jsonb_build_array(jsonb_build_object(
      'label', coalesce(nullif(left(v_dist, 60), ''), 'General'),
      'distance_km', null,
      'price_usd', case when v_free then null else v_price_n end,
      'is_free', v_free));
  end if;

  v_payload := jsonb_strip_nulls(jsonb_build_object(
    'from_submission', true,
    'title', btrim(p ->> 'title'),
    'sport_guess', case when p ->> 'sport' = 'otro' then 'otros' else p ->> 'sport' end,
    'other_sport', p ->> 'otherSport',
    'starts_at', (p ->> 'date') || 'T' || v_time || ':00-04:00',
    'time_assumed', nullif(btrim(coalesce(p ->> 'time', '')), '') is null,
    'venue_name', p ->> 'venue',
    'city', p ->> 'city',
    'state', p ->> 'state',
    'registration_url', p ->> 'registrationUrl',
    'organizer_name', p ->> 'organizerName',
    'instagram', p ->> 'instagram',
    'contact', s.contact_info,
    'notes', p ->> 'notes',
    'races', v_races));

  return public.ingest_upsert_candidate(
    'comunidad',
    'https://impulso.kinetiacode.com/comunidad/' || s.id::text,
    encode(sha256(convert_to(v_payload::text, 'UTF8')), 'hex'),
    v_payload);
end;
$$;

-- Trigger: crea el candidato y avisa al equipo en el acto (Edge Function `ingest` en modo aviso).
-- Cada paso va en su propio bloque: un fallo del aviso nunca deshace el candidato ni rompe el formulario.
create or replace function public.submission_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type <> 'new_event' then return new; end if;

  begin
    perform public.submission_to_candidate(new.id);
  exception when others then
    raise warning 'submission_after_insert (candidato): %', sqlerrm;
    return new;
  end;

  -- Aviso "mejor esfuerzo": sin pg_net o sin secretos en la bóveda, el cron diario lo recupera.
  begin
    if to_regnamespace('net') is not null and to_regnamespace('vault') is not null then
      execute $q$
        select net.http_post(
          url     := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/ingest',
          headers := jsonb_build_object(
            'Content-Type',  'application/json',
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'ingest_service_key')),
          body    := jsonb_build_object('notify_only', true),
          timeout_milliseconds := 60000)
        where exists (select 1 from vault.decrypted_secrets where name = 'project_url')
          and exists (select 1 from vault.decrypted_secrets where name = 'ingest_service_key')
      $q$;
    end if;
  exception when others then
    raise warning 'submission_after_insert (aviso): %', sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists submissions_review_queue on public.submissions;
create trigger submissions_review_queue after insert on public.submissions
  for each row execute function public.submission_after_insert();

revoke all on function public.submission_to_candidate(uuid) from public, anon, authenticated;
revoke all on function public.submission_after_insert() from public, anon, authenticated;
grant execute on function public.submission_to_candidate(uuid) to service_role;

-- Recupera lo ya enviado antes de esta migración (los pendientes entran a la cola).
do $$
declare r record;
begin
  for r in select id from public.submissions where type = 'new_event' and status = 'pending' loop
    perform public.submission_to_candidate(r.id);
  end loop;
end;
$$;
