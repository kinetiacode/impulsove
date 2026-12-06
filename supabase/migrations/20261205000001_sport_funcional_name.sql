-- =============================================================================
-- Impulso VE — La categoría "Hyrox / Funcional" pasa a llamarse "Funcional"
--   HYROX es una marca registrada: no se usa como nombre de categoría genérica para eventos
--   que no son oficiales. Solo cambia el nombre visible; el slug `hyrox` se mantiene para no
--   romper filtros, preferencias guardadas en los teléfonos ni enlaces existentes.
--   Un evento HYROX oficial puede seguir llamándose así en su propio título.
-- =============================================================================
update public.sports set name = 'Funcional' where slug = 'hyrox';
