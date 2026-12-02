-- =============================================================================
-- Impulso VE — Pin aproximado de Higuerote
--   La sede publicada es solo la ciudad: el pin marca el centro y la interfaz lo indica.
--   Fuente: OpenStreetMap (Nominatim).
-- =============================================================================
update public.venues set lat = 10.4877918, lng = -66.1011905
 where lat is null and city = 'Higuerote' and name = 'Higuerote';
