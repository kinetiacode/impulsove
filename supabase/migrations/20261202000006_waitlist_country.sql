-- =============================================================================
-- Impulso VE — País de cada inscripción a la lista de espera (código ISO de 2 letras)
--   Lo aporta el servidor web (cabecera de Cloudflare); no se le pregunta a la persona.
--   Parámetros nuevos con valor por defecto: los clientes anteriores siguen funcionando.
--   (`wants_beta` queda sin uso: ya no se ofrece probar la beta.)
-- =============================================================================
alter table public.waitlist_leads add column if not exists country text check (country ~ '^[A-Z]{2}$');

drop function if exists public.join_waitlist(text, public.device_os, text, boolean);

create function public.join_waitlist(
  p_email      text,
  p_device_os  public.device_os,
  p_city       text default null,
  p_wants_beta boolean default null,
  p_country    text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_inserted boolean;
  v_country  text := case when upper(btrim(p_country)) ~ '^[A-Z]{2}$' then upper(btrim(p_country)) end;
begin
  insert into public.waitlist_leads as wl (email, device_os, city, wants_beta, country)
  values (lower(btrim(p_email)), p_device_os, nullif(btrim(p_city), ''), coalesce(p_wants_beta, false), v_country)
  on conflict ((lower(email))) do update
    set device_os  = excluded.device_os,
        city       = coalesce(excluded.city, wl.city),
        wants_beta = coalesce(p_wants_beta, wl.wants_beta),
        country    = coalesce(excluded.country, wl.country)
  returning (xmax = 0) into v_inserted;

  return v_inserted;
end;
$$;

revoke all on function public.join_waitlist(text, public.device_os, text, boolean, text) from public;
grant execute on function public.join_waitlist(text, public.device_os, text, boolean, text) to anon, authenticated, service_role;
