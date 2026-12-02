-- =============================================================================
-- Impulso VE — Catálogo de deportes (dato de referencia, no de ejemplo)
--   Lo necesitan la ingesta/aprobación (resuelve `sport_guess` → sports.slug) y las tarjetas.
--   Idempotente: coincide con seed.sql, que lo repite para entornos locales.
-- =============================================================================
insert into public.sports (slug, name, color, icon, sort_order) values
  ('running',   'Running',           '#FF5A1F', 'footprints', 1),
  ('trail',     'Trail',             '#3DBE6A', 'mountain',   2),
  ('hyrox',     'Hyrox / Funcional', '#EF4444', 'dumbbell',   3),
  ('ciclismo',  'Ciclismo',          '#FFC21A', 'bike',       4),
  ('triatlon',  'Triatlón',          '#FF7A90', 'medal',      5),
  ('natacion',  'Natación',          '#2DD4BF', 'waves',      6),
  ('run-clubs', 'Run Clubs',         '#C8F135', 'users',      7)
on conflict (slug) do update
  set name = excluded.name, color = excluded.color, icon = excluded.icon, sort_order = excluded.sort_order;
