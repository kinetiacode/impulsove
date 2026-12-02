-- =============================================================================
-- Impulso VE — Coordenadas de sedes ya publicadas
--   La aprobación creaba la sede sin lat/lng y el mapa no tenía pines. Los eventos nuevos se
--   geocodifican al aprobar (web); esto completa las sedes conocidas que ya existían.
--   Fuente: OpenStreetMap (Nominatim).
-- =============================================================================
update public.venues set lat = 10.4897968, lng = -66.8837517
 where lat is null and city = 'Caracas' and name ilike '%estadio universitario%';

update public.venues set lat = 10.4992125, lng = -66.7854651
 where lat is null and city = 'Caracas' and (name ilike '%universidad metropolitana%' or name ilike '%unimet%');
