-- =============================================================================
-- RutaVE — seed de desarrollo
--
-- IMPORTANTE: datos para desarrollo y QA. Las sedes y coordenadas son reales; las fechas,
-- precios y algunos organizadores/clubes son ilustrativos y DEBEN verificarse con cada
-- organizador antes de producción (actualizar `last_verified_at` al confirmar).
-- Solo se incluyen enlaces/handles confirmados en el material de referencia; los demás quedan
-- en NULL para que la app oculte el botón (regla: cero botones muertos).
--
-- Fechas relativas a la fecha de ejecución (ver pg_temp.seed_ts). Hora local Venezuela: UTC-4 (-04).
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Deportes (debe coincidir con packages/shared/src/sports.ts)
-- -----------------------------------------------------------------------------
insert into public.sports (slug, name, color, icon, sort_order) values
  ('running',   'Running',           '#FF5A1F', 'footprints', 1),
  ('trail',     'Trail',             '#3DBE6A', 'mountain',   2),
  ('hyrox',     'Hyrox / Funcional', '#EF4444', 'dumbbell',   3),
  ('ciclismo',  'Ciclismo',          '#FFC21A', 'bike',       4),
  ('triatlon',  'Triatlón',          '#FF7A90', 'medal',      5),
  ('natacion',  'Natación',          '#2DD4BF', 'waves',      6),
  ('run-clubs', 'Run Clubs',         '#C8F135', 'users',      7),
  ('otros',     'Otros',             '#8B93A1', 'trophy',     8)
on conflict (slug) do update
  set name = excluded.name, color = excluded.color, icon = excluded.icon, sort_order = excluded.sort_order;

-- -----------------------------------------------------------------------------
-- Organizadores
-- -----------------------------------------------------------------------------
insert into public.organizers (slug, name, instagram_handle, website_url, is_verified) values
  ('hipereventos',          'Hipereventos',                 'hipereventos', 'https://hipereventos.com',   true),
  ('retos-venezuela',       'Retos Venezuela',              null,           'https://retosvenezuela.com', true),
  ('lecheria-endurance',    'Lechería Endurance',           null,           null,                         false),
  ('litoral-aguas-abiertas','Litoral Aguas Abiertas',       null,           null,                         false),
  ('andes-bike',            'Andes Bike Mérida',            null,           null,                         false),
  ('andes-trail',           'Andes Trail Team',             null,           null,                         false),
  ('zulia-runners',         'Zulia Runners',                null,           null,                         false),
  ('funcional-open-ve',     'Funcional Open VE',            null,           null,                         false),
  ('rueda-libre-caracas',   'Rueda Libre Caracas',          null,           null,                         false),
  ('corre-por-todos',       'Fundación Corre por Todos',    null,           null,                         false),
  ('lara-corre',            'Lara Corre',                   null,           null,                         false)
on conflict (slug) do nothing;

-- -----------------------------------------------------------------------------
-- Sedes (coordenadas reales aproximadas al punto de salida)
-- -----------------------------------------------------------------------------
insert into public.venues (name, city, state, address, lat, lng) values
  ('Av. Río de Janeiro, Las Mercedes',    'Caracas',      'Miranda',          'Av. Río de Janeiro frente al CCCT de Las Mercedes', 10.4830, -66.8590),
  ('Paseo Los Próceres',                  'Caracas',      'Distrito Capital', 'Paseo Los Próceres, Fuerte Tiuna',                 10.4610, -66.8890),
  ('Av. Bolívar, Caracas',                'Caracas',      'Distrito Capital', 'Av. Bolívar, frente a Parque Central',             10.5000, -66.9040),
  ('Sabas Nieves, Waraira Repano',        'Caracas',      'Miranda',          'Puesto de guardaparques Sabas Nieves, Altamira',   10.5100, -66.8470),
  ('Parque del Este',                     'Caracas',      'Miranda',          'Entrada principal Parque Generalísimo Francisco de Miranda', 10.4943, -66.8370),
  ('Plaza Francia, Altamira',             'Caracas',      'Miranda',          'Plaza Francia (Obelisco), Altamira',               10.4964, -66.8494),
  ('Parque Fernando Peñalver',            'Valencia',     'Carabobo',         'Av. Paseo Cabriales, Valencia',                    10.1760, -68.0050),
  ('Forum de Valencia',                   'Valencia',     'Carabobo',         'Av. Paseo Cabriales, Naguanagua',                  10.2190, -68.0030),
  ('Parque Negra Hipólita',               'Valencia',     'Carabobo',         'Av. Bolívar Norte, Valencia',                      10.2080, -68.0010),
  ('Av. Principal de Lechería',           'Lechería',     'Anzoátegui',       'Av. Principal de Lechería, sector Playa Lido',     10.1930, -64.6930),
  ('El Morro, Lechería',                  'Lechería',     'Anzoátegui',       'Bahía de El Morro, Lechería',                      10.2010, -64.6880),
  ('Playa Los Ángeles, Naiguatá',         'Naiguatá',     'La Guaira',        'Playa Los Ángeles, Naiguatá',                      10.6180, -66.7360),
  ('Plaza Bolívar de Mérida',             'Mérida',       'Mérida',           'Plaza Bolívar, centro de Mérida',                   8.5980, -71.1440),
  ('La Culata, Sierra Nevada',            'Mérida',       'Mérida',           'Acceso al Parque Nacional Sierra de La Culata',     8.7000, -71.0750),
  ('Vereda del Lago',                     'Maracaibo',    'Zulia',            'Parque Vereda del Lago, entrada Av. El Milagro',   10.6780, -71.6070),
  ('Parque del Este Barquisimeto',        'Barquisimeto', 'Lara',             'Parque Zoológico y Botánico Bararida, Av. Libertador', 10.0700, -69.2950);

-- -----------------------------------------------------------------------------
-- Eventos (marcas/series) + ediciones + modalidades
-- Helper temporal para insertar edición + carreras a partir de slugs.
-- -----------------------------------------------------------------------------
create or replace function pg_temp.add_event(
  p_slug text, p_title text, p_sport text, p_organizer text, p_surface text,
  p_featured boolean, p_description text
) returns uuid language plpgsql as $$
declare v_id uuid;
begin
  insert into public.events (slug, title, description, sport_id, organizer_id, surface_type, is_featured)
  values (
    p_slug, p_title, p_description,
    (select id from public.sports where slug = p_sport),
    (select id from public.organizers where slug = p_organizer),
    p_surface, p_featured
  )
  returning id into v_id;
  return v_id;
end $$;

-- Fechas relativas a HOY (America/Caracas): seed_ts(n, 'HH:MM') = hoy + n días a esa hora local.
-- Los desfases conservan la distribución original (anclada al 28-nov-2026), así el feed siempre
-- tiene la misma forma: 1 edición pasada, el resto vigente. Evita que db:check envejezca.
create or replace function pg_temp.seed_ts(p_days int, p_time text) returns timestamptz
language sql stable as $$
  select (((now() at time zone 'America/Caracas')::date + p_days) + p_time::time) at time zone 'America/Caracas'
$$;

create or replace function pg_temp.add_edition(
  p_event_slug text, p_slug text, p_title text, p_venue text, p_starts_at timestamptz,
  p_registration_url text, p_races jsonb,
  p_status public.edition_status default 'published',
  p_verified_days_ago int default 2
) returns uuid language plpgsql as $$
declare v_id uuid; v_race jsonb; v_i int := 0;
begin
  insert into public.event_editions (event_id, venue_id, slug, year, title, starts_at, registration_url, status, last_verified_at)
  values (
    (select id from public.events where slug = p_event_slug),
    (select id from public.venues where name = p_venue),
    p_slug, extract(year from p_starts_at at time zone 'America/Caracas')::int, p_title, p_starts_at,
    p_registration_url, p_status, now() - make_interval(days => p_verified_days_ago)
  )
  returning id into v_id;

  for v_race in select * from jsonb_array_elements(p_races) loop
    insert into public.event_races (edition_id, label, distance_km, price_usd, is_free, price_notes, sort_order)
    values (
      v_id,
      v_race->>'label',
      (v_race->>'km')::numeric,
      (v_race->>'usd')::numeric,
      coalesce((v_race->>'free')::boolean, false),
      v_race->>'notes',
      v_i
    );
    v_i := v_i + 1;
  end loop;
  return v_id;
end $$;

-- Running ---------------------------------------------------------------------
select pg_temp.add_event('la-media-hipereventos', 'La Media Hipereventos', 'running', 'hipereventos', 'asfalto', true,
  'Media maratón urbana por Las Mercedes, Chuao y Bello Monte con cronometraje por chip, hidratación cada 2,5 km y medalla finisher. Una de las carreras de asfalto más rápidas de Caracas.');
select pg_temp.add_edition('la-media-hipereventos', 'la-media-hipereventos-2026', 'La Media Hipereventos 21K',
  'Av. Río de Janeiro, Las Mercedes', pg_temp.seed_ts(1, '06:00'), 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":30},{"label":"21K","km":21.1,"usd":35,"notes":"Ref. tasa BCV del día de pago"}]');

select pg_temp.add_event('reto-impronta', 'Reto Impronta', 'running', 'hipereventos', 'asfalto', false,
  'Clásica ruta rápida por Las Mercedes y Chuao con circuito certificado, cronometraje con chip y medalla conmemorativa para todos los finishers.');
select pg_temp.add_edition('reto-impronta', 'reto-impronta-2026', 'Reto Impronta — 7ma Edición',
  'Av. Río de Janeiro, Las Mercedes', pg_temp.seed_ts(8, '06:00'), 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":35},{"label":"21K","km":21.1,"usd":45,"notes":"Ref. tasa BCV"}]');

select pg_temp.add_event('caracas-rock', 'Gatorade Caracas Rock', 'running', 'hipereventos', 'asfalto', false,
  'Carrera de 10K con bandas en vivo a lo largo del recorrido por la Av. Bolívar. Ambiente de concierto de principio a fin.');
-- Edición pasada: debe quedar oculta del feed (valida el orden cronológico estricto).
select pg_temp.add_edition('caracas-rock', 'caracas-rock-2026', 'XXV Gatorade Caracas Rock 10K',
  'Av. Bolívar, Caracas', pg_temp.seed_ts(-55, '06:30'), 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":30}]', 'published', 60);
select pg_temp.add_edition('caracas-rock', 'caracas-rock-2027', 'XXVI Gatorade Caracas Rock 10K',
  'Av. Bolívar, Caracas', pg_temp.seed_ts(64, '06:30'), 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":32}]');

select pg_temp.add_event('maraton-caf', 'Maratón CAF', 'running', 'hipereventos', 'asfalto', true,
  'El maratón de Caracas: 42K, 21K y 10K por las principales avenidas de la ciudad, con salida y llegada en Los Próceres. Clasificatoria y con amplio apoyo de hidratación.');
select pg_temp.add_edition('maraton-caf', 'maraton-caf-2027', 'Maratón CAF 2027',
  'Paseo Los Próceres', pg_temp.seed_ts(134, '05:30'), 'https://hipereventos.com',
  '[{"label":"10K","km":10,"usd":35},{"label":"21K","km":21.1,"usd":45},{"label":"42K","km":42.2,"usd":60,"notes":"Cuotas disponibles con el organizador"}]');

select pg_temp.add_event('corrida-navidena-valencia', 'Corrida Navideña Valencia', 'running', 'retos-venezuela', 'asfalto', false,
  'Carrera familiar de fin de año alrededor del Parque Fernando Peñalver. Disfraces navideños bienvenidos y categoría infantil.');
select pg_temp.add_edition('corrida-navidena-valencia', 'corrida-navidena-valencia-2026', 'Corrida Navideña Valencia 10K',
  'Parque Fernando Peñalver', pg_temp.seed_ts(15, '06:30'), 'https://retosvenezuela.com',
  '[{"label":"5K","km":5,"usd":20},{"label":"10K","km":10,"usd":25,"notes":"Precio en USD con referencia en Bs"}]');

select pg_temp.add_event('lecheria-10k', 'Lechería 10K Costa Azul', 'running', 'lecheria-endurance', 'asfalto', false,
  'Ruta plana frente al mar por la Av. Principal de Lechería hasta El Morro. Ideal para buscar marca personal en 10K.');
select pg_temp.add_edition('lecheria-10k', 'lecheria-10k-2027', 'Lechería 10K Costa Azul 2027',
  'Av. Principal de Lechería', pg_temp.seed_ts(43, '06:00'), null,
  '[{"label":"5K","km":5,"usd":20},{"label":"10K","km":10,"usd":28}]');

select pg_temp.add_event('media-maraton-del-lago', 'Media Maratón del Lago', 'running', 'zulia-runners', 'asfalto', false,
  'Media maratón con vista al Lago de Maracaibo, salida temprana para evitar el calor y recorrido por la Vereda y la Av. El Milagro.');
select pg_temp.add_edition('media-maraton-del-lago', 'media-maraton-del-lago-2027', 'Media Maratón del Lago 2027',
  'Vereda del Lago', pg_temp.seed_ts(78, '05:30'), null,
  '[{"label":"5K","km":5,"usd":15},{"label":"10K","km":10,"usd":22},{"label":"21K","km":21.1,"usd":30}]');

select pg_temp.add_event('5k-solidario-parque-del-este', '5K Solidario Parque del Este', 'running', 'corre-por-todos', 'asfalto', false,
  'Carrera recreativa gratuita a beneficio de la recolección de juguetes de diciembre. Lleva un juguete nuevo y sin envolver.');
select pg_temp.add_edition('5k-solidario-parque-del-este', '5k-solidario-parque-del-este-2026', '5K Solidario Parque del Este',
  'Parque del Este', pg_temp.seed_ts(22, '07:00'), null,
  '[{"label":"5K","km":5,"free":true,"notes":"Gratis · trae un juguete nuevo"}]');

select pg_temp.add_event('barquisimeto-15k-crepuscular', 'Barquisimeto 15K Crepuscular', 'running', 'lara-corre', 'asfalto', false,
  'Carrera al atardecer en la ciudad crepuscular, con salida y llegada en el Parque del Este de Barquisimeto.');
select pg_temp.add_edition('barquisimeto-15k-crepuscular', 'barquisimeto-15k-crepuscular-2027', 'Barquisimeto 15K Crepuscular',
  'Parque del Este Barquisimeto', pg_temp.seed_ts(56, '17:00'), null,
  '[{"label":"10K","km":10,"usd":20},{"label":"15K","km":15,"usd":25}]');

-- Trail -----------------------------------------------------------------------
select pg_temp.add_event('verticalrun-nocturna', 'VerticalRUN Nocturna', 'trail', 'retos-venezuela', 'trail', false,
  'Subida nocturna al Waraira Repano desde Sabas Nieves con frontal obligatoria. Desnivel exigente y vista de Caracas iluminada.');
select pg_temp.add_edition('verticalrun-nocturna', 'verticalrun-nocturna-2026', 'VerticalRUN Nocturna — Waraira Repano',
  'Sabas Nieves, Waraira Repano', pg_temp.seed_ts(6, '17:30'), 'https://retosvenezuela.com',
  '[{"label":"7K","km":7,"usd":30,"notes":"Frontal obligatoria"},{"label":"14K","km":14,"usd":40,"notes":"Frontal obligatoria"}]');

select pg_temp.add_event('ultra-trail-sierra-nevada', 'Ultra Trail Sierra de La Culata', 'trail', 'andes-trail', 'trail', false,
  'Trail de alta montaña en los Andes merideños con pasos sobre los 3.500 m. Requiere experiencia previa en montaña para 50K y 80K.');
select pg_temp.add_edition('ultra-trail-sierra-nevada', 'ultra-trail-la-culata-2027', 'Ultra Trail Sierra de La Culata 2027',
  'La Culata, Sierra Nevada', pg_temp.seed_ts(147, '05:00'), null,
  '[{"label":"21K","km":21,"usd":45},{"label":"50K","km":50,"usd":70},{"label":"80K","km":80,"usd":95,"notes":"Material obligatorio de montaña"}]');

-- Hyrox / Funcional -----------------------------------------------------------
select pg_temp.add_event('funcional-open-valencia', 'Funcional Open Valencia', 'hyrox', 'funcional-open-ve', 'indoor', false,
  'Competencia de fitness funcional en formato 8 × 1 km de carrera + 8 estaciones (sled, remo, wall balls). Categorías individual, dobles y relevo.');
select pg_temp.add_edition('funcional-open-valencia', 'funcional-open-valencia-2027', 'Funcional Open Valencia 2027',
  'Forum de Valencia', pg_temp.seed_ts(49, '08:00'), null,
  '[{"label":"Individual","km":8,"usd":70},{"label":"Dobles","km":8,"usd":60,"notes":"Precio por persona"},{"label":"Relevo x4","km":8,"usd":45,"notes":"Precio por persona"}]');

select pg_temp.add_event('desafio-funcional-caracas', 'Desafío Funcional Caracas', 'hyrox', 'funcional-open-ve', 'indoor', false,
  'Formato híbrido de carrera y estaciones funcionales en Caracas. Ideal como primera experiencia competitiva para atletas de box.');
select pg_temp.add_edition('desafio-funcional-caracas', 'desafio-funcional-caracas-2027', 'Desafío Funcional Caracas 2027',
  'Parque del Este', pg_temp.seed_ts(91, '08:00'), null,
  '[{"label":"Individual","km":8,"usd":65},{"label":"Dobles","km":8,"usd":55,"notes":"Precio por persona"}]');

-- Ciclismo --------------------------------------------------------------------
select pg_temp.add_event('gran-fondo-merida', 'Gran Fondo Mérida', 'ciclismo', 'andes-bike', 'asfalto', false,
  'Ruta de ruta por la Trasandina con salida desde la Plaza Bolívar de Mérida. Medio fondo y gran fondo con abastecimiento cada 25 km.');
select pg_temp.add_edition('gran-fondo-merida', 'gran-fondo-merida-2027', 'Gran Fondo Mérida 2027',
  'Plaza Bolívar de Mérida', pg_temp.seed_ts(99, '06:30'), null,
  '[{"label":"Medio Fondo","km":60,"usd":30},{"label":"Gran Fondo","km":110,"usd":45}]');

select pg_temp.add_event('pedalada-nocturna-caracas', 'Pedalada Nocturna Caracas', 'ciclismo', 'rueda-libre-caracas', 'asfalto', false,
  'Rodada recreativa nocturna y gratuita por Los Próceres. Casco y luces obligatorias; ritmo tranquilo y apto para todo público.');
select pg_temp.add_edition('pedalada-nocturna-caracas', 'pedalada-nocturna-caracas-2026-12', 'Pedalada Nocturna Caracas — Diciembre',
  'Paseo Los Próceres', pg_temp.seed_ts(13, '19:30'), null,
  '[{"label":"Recreativa 20K","km":20,"free":true,"notes":"Gratis · casco y luces obligatorias"}]');

-- Triatlón --------------------------------------------------------------------
-- Triatlón: distance_km NULL (la suma de disciplinas no es comparable con distancias de carrera).
select pg_temp.add_event('triatlon-sprint-lecheria', 'Triatlón de Lechería', 'triatlon', 'lecheria-endurance', 'mixto', false,
  'Natación en la bahía de El Morro, ciclismo por la Av. Principal y carrera a pie frente al mar. Distancias sprint y olímpica.');
select pg_temp.add_edition('triatlon-sprint-lecheria', 'triatlon-lecheria-2027', 'Triatlón de Lechería 2027',
  'El Morro, Lechería', pg_temp.seed_ts(85, '06:30'), null,
  '[{"label":"Sprint","usd":55,"notes":"750 m · 20 km · 5 km"},{"label":"Olímpico","usd":80,"notes":"1,5 km · 40 km · 10 km"}]');

-- Natación --------------------------------------------------------------------
select pg_temp.add_event('travesia-naiguata', 'Travesía Aguas Abiertas Naiguatá', 'natacion', 'litoral-aguas-abiertas', 'aguas_abiertas', false,
  'Travesía de aguas abiertas en el litoral central con boyas cada 250 m, kayaks de seguridad y gorro oficial incluido.');
select pg_temp.add_edition('travesia-naiguata', 'travesia-naiguata-2027', 'Travesía Aguas Abiertas Naiguatá 2027',
  'Playa Los Ángeles, Naiguatá', pg_temp.seed_ts(106, '07:30'), null,
  '[{"label":"1,5K","km":1.5,"usd":25},{"label":"3K","km":3,"usd":35}]');

-- Edición en borrador: NO debe ser visible para anon (valida RLS).
select pg_temp.add_edition('maraton-caf', 'maraton-caf-2028-borrador', 'Maratón CAF 2028',
  'Paseo Los Próceres', pg_temp.seed_ts(498, '05:30'), null,
  '[{"label":"42K","km":42.2,"usd":65}]', 'draft');

-- -----------------------------------------------------------------------------
-- Run Clubs (sesiones semanales gratuitas)
-- -----------------------------------------------------------------------------
insert into public.recurring_sessions
  (slug, title, description, day_of_week, start_time, meeting_point, city, state, lat, lng, pace_info, distance_label)
values
  ('pace-0-run', 'Pace 0 Run',
   'Shakeout nocturno de mitad de semana. Nadie se queda atrás: el grupo espera en cada vuelta.',
   4, '18:30', 'Plaza Francia, Altamira', 'Caracas', 'Miranda', 10.4964, -66.8494,
   'Todos los ritmos', '5K'),
  ('parque-del-este-runners', 'Parque del Este Runners',
   'Fondo de sábado dentro del Parque del Este con grupos por ritmo y estiramiento al final.',
   6, '06:00', 'Entrada principal, Parque del Este', 'Caracas', 'Miranda', 10.4943, -66.8370,
   'Grupos de 5:00 a 7:30 min/km', '10K fondo'),
  ('avila-trail-club', 'Ávila Trail Club',
   'Subida dominical a Sabas Nieves para iniciarse en montaña. Lleva agua y calzado con agarre.',
   0, '06:30', 'Puesto de guardaparques Sabas Nieves', 'Caracas', 'Miranda', 10.5100, -66.8470,
   'Ritmo conversacional, caminata permitida', '6K trail'),
  ('valencia-night-runners', 'Valencia Night Runners',
   'Rodaje nocturno por el Parque Negra Hipólita con chalecos reflectivos y regreso en grupo.',
   2, '19:00', 'Parque Negra Hipólita, Av. Bolívar Norte', 'Valencia', 'Carabobo', 10.2080, -68.0010,
   'Todos los ritmos', '6K'),
  ('lecheria-run-club', 'Lechería Run Club',
   'Atardecer frente al mar desde Playa Lido hasta El Morro, con opción de chapuzón al final.',
   3, '18:00', 'Av. Principal de Lechería, Playa Lido', 'Lechería', 'Anzoátegui', 10.1930, -64.6930,
   'Grupos de 5:30 y 6:30 min/km', '5–8K'),
  ('vereda-runners-maracaibo', 'Vereda Runners Maracaibo',
   'Rodaje de lunes por la Vereda del Lago para arrancar la semana. Hidratación compartida.',
   1, '18:00', 'Vereda del Lago, entrada Av. El Milagro', 'Maracaibo', 'Zulia', 10.6780, -71.6070,
   'Todos los ritmos', '6K'),
  ('merida-run-club', 'Mérida Run Club',
   'Sábados de altura por el centro de Mérida con subida opcional. Ideal para ganar fondo.',
   6, '07:00', 'Plaza Bolívar de Mérida', 'Mérida', 'Mérida', 8.5980, -71.1440,
   'Todos los ritmos', '8K');

commit;
