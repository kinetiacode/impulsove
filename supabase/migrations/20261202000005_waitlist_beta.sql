-- =============================================================================
-- Impulso VE — La lista de espera distingue "quiero probar la beta" de "avísenme al lanzar"
--   `p_wants_beta` tiene valor por defecto: los clientes anteriores siguen funcionando.
-- =============================================================================
alter table public.waitlist_leads add column if not exists wants_beta boolean not null default false;

drop function if exists public.join_waitlist(text, public.device_os, text);

create function public.join_waitlist(
  p_email      text,
  p_device_os  public.device_os,
  p_city       text default null,
  p_wants_beta boolean default null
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
  insert into public.waitlist_leads as wl (email, device_os, city, wants_beta)
  values (lower(btrim(p_email)), p_device_os, nullif(btrim(p_city), ''), coalesce(p_wants_beta, false))
  on conflict ((lower(email))) do update
    set device_os  = excluded.device_os,
        city       = coalesce(excluded.city, wl.city),
        wants_beta = coalesce(p_wants_beta, wl.wants_beta)
  returning (xmax = 0) into v_inserted;

  return v_inserted;
end;
$$;

revoke all on function public.join_waitlist(text, public.device_os, text, boolean) from public;
grant execute on function public.join_waitlist(text, public.device_os, text, boolean) to anon, authenticated, service_role;
