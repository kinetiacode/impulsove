-- =============================================================================
-- Impulso VE — Los run clubs enviados por el formulario también pasan por revisión
--   Un envío `new_club` se convierte en candidato (fuente "comunidad", payload.kind = 'club'),
--   llega en el mismo correo y, al aprobarlo, se crea en `recurring_sessions`.
-- =============================================================================

create or replace function public.club_submission_to_candidate(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s         public.submissions%rowtype;
  p         jsonb;
  v_payload jsonb;
begin
  select * into s from public.submissions where id = p_id;
  if not found or s.type <> 'new_club' then return 'skipped'; end if;
  p := s.payload;

  v_payload := jsonb_strip_nulls(jsonb_build_object(
    'from_submission', true,
    'kind', 'club',
    'title', btrim(p ->> 'title'),
    'day_of_week', p -> 'dayOfWeek',
    'time', p ->> 'time',
    'meeting_point', p ->> 'meetingPoint',
    'city', p ->> 'city',
    'state', p ->> 'state',
    'pace', p ->> 'pace',
    'instagram', p ->> 'instagram',
    'contact', s.contact_info,
    'notes', p ->> 'notes'));

  return public.ingest_upsert_candidate(
    'comunidad',
    'https://impulso.kinetiacode.com/comunidad/' || s.id::text,
    encode(sha256(convert_to(v_payload::text, 'UTF8')), 'hex'),
    v_payload);
end;
$$;

create or replace function public.submission_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type not in ('new_event', 'new_club') then return new; end if;

  begin
    if new.type = 'new_club' then
      perform public.club_submission_to_candidate(new.id);
    else
      perform public.submission_to_candidate(new.id);
    end if;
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

-- La aprobación de eventos queda igual, ahora con otro nombre; la función pública reparte.
alter function public.ingest_approve_candidate(uuid) rename to ingest_approve_event_candidate;

create function public.ingest_approve_candidate(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c       public.ingest_candidates%rowtype;
  v_title text;
  v_point text;
  v_city  text;
  v_state text;
  v_ig    text;
  v_day   smallint;
  v_time  time;
  v_base  text;
  v_slug  text;
  v_n     int := 1;
begin
  select * into c from public.ingest_candidates where review_token = p_token for update;
  if not found or c.payload ->> 'kind' is distinct from 'club' then
    return public.ingest_approve_event_candidate(p_token);
  end if;
  if c.status = 'approved' then return jsonb_build_object('result', 'already_approved'); end if;
  if c.status = 'rejected' then return jsonb_build_object('result', 'already_rejected'); end if;

  v_title := nullif(btrim(c.payload ->> 'title'), '');
  v_point := nullif(btrim(c.payload ->> 'meeting_point'), '');
  v_city  := nullif(btrim(c.payload ->> 'city'), '');
  v_state := nullif(btrim(c.payload ->> 'state'), '');
  v_ig    := ltrim(btrim(c.payload ->> 'instagram'), '@');
  if v_ig !~ '^[A-Za-z0-9._]{1,30}$' then v_ig := null; end if;
  begin
    v_day  := (c.payload ->> 'day_of_week')::smallint;
    v_time := (c.payload ->> 'time')::time;
  exception when others then
    return jsonb_build_object('result', 'invalid');
  end;
  if v_title is null or v_point is null or v_city is null or v_state is null
     or v_time is null or v_day is null or v_day not between 0 and 6 then
    return jsonb_build_object('result', 'invalid');
  end if;

  v_base := public.ingest_slugify(v_title);
  v_slug := v_base;
  while exists (select 1 from public.recurring_sessions where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := left(v_base, 75) || '-' || v_n;
  end loop;

  insert into public.recurring_sessions
    (slug, title, day_of_week, start_time, meeting_point, city, state, instagram_handle, pace_info)
  values
    (v_slug, v_title, v_day, v_time, v_point, v_city, v_state, v_ig, nullif(btrim(c.payload ->> 'pace'), ''));

  update public.ingest_candidates set status = 'approved', reviewed_at = now() where id = c.id;
  return jsonb_build_object('result', 'approved', 'kind', 'club');
end;
$$;

revoke all on function public.club_submission_to_candidate(uuid) from public, anon, authenticated;
revoke all on function public.submission_after_insert() from public, anon, authenticated;
revoke all on function public.ingest_approve_event_candidate(uuid) from public, anon, authenticated;
revoke all on function public.ingest_approve_candidate(uuid) from public, anon, authenticated;
grant execute on function public.club_submission_to_candidate(uuid) to service_role;
grant execute on function public.ingest_approve_event_candidate(uuid) to service_role;
grant execute on function public.ingest_approve_candidate(uuid) to service_role;

-- Los run clubs ya enviados y sin revisar entran a la cola.
do $$
declare r record;
begin
  for r in select id from public.submissions where type = 'new_club' and status = 'pending' loop
    begin
      perform public.club_submission_to_candidate(r.id);
    exception when others then
      raise warning 'club pendiente %: %', r.id, sqlerrm;
    end;
  end loop;
end;
$$;
