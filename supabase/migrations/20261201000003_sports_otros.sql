-- =============================================================================
-- Impulso VE — Deporte "Otros"
--   Para eventos deportivos que no encajan en el resto del catálogo (o que la ingesta no pudo
--   clasificar con certeza): en vez de forzarlos a "running", se publican como "Otros".
-- =============================================================================
insert into public.sports (slug, name, color, icon, sort_order) values
  ('otros', 'Otros', '#8B93A1', 'trophy', 8)
on conflict (slug) do update
  set name = excluded.name, color = excluded.color, icon = excluded.icon, sort_order = excluded.sort_order;
