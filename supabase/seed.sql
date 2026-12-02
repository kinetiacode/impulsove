-- =============================================================================
-- RutaVE — seed de desarrollo
--
-- IMPORTANTE: datos para desarrollo y QA. Las sedes son reales (coordenadas aproximadas); las fechas,
-- precios y algunos organizadores/clubes son ilustrativos y DEBEN verificarse con cada
-- organizador antes de producción (actualizar `last_verified_at` al confirmar).
-- Solo se incluyen enlaces/handles confirmados en el material de referencia; los demás quedan
-- en NULL para que la app oculte el botón (regla: cero botones muertos).
--
-- Partidos (LVBP, FUTVE, baloncesto) y torneos: equipos y estadios reales, pero los CALENDARIOS son
-- ilustrativos: sustituir por el fixture oficial de cada liga antes de producción.
--
-- Fechas relativas al lanzamiento (nov 2026). Hora local Venezuela: UTC-4 (-04).
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Deportes (debe coincidir con packages/shared/src/sports.ts)
-- -----------------------------------------------------------------------------
insert into public.sports (slug, name, color, icon, sort_order, category) values
  ('running',         'Running',           '#FF5A1F', 'footprints',  1, 'resistencia'),
  ('trail',           'Trail',             '#3DBE6A', 'mountain',    2, 'resistencia'),
  ('hyrox',           'Hyrox / Funcional', '#EF4444', 'dumbbell',    3, 'resistencia'),
  ('ciclismo',        'Ciclismo',          '#FFC21A', 'bike',        4, 'resistencia'),
  ('triatlon',        'Triatlón',          '#FF7A90', 'medal',       5, 'resistencia'),
  ('natacion',        'Natación',          '#2DD4BF', 'waves',       6, 'resistencia'),
  ('run-clubs',       'Run Clubs',         '#C8F135', 'users',       7, 'resistencia'),
  ('futbol',          'Fútbol',            '#3B82F6', 'goal',        8, 'equipo'),
  ('beisbol',         'Béisbol',           '#A78BFA', 'diamond',     9, 'equipo'),
  ('baloncesto',      'Baloncesto',        '#E879F9', 'circle-dot', 10, 'equipo'),
  ('voleibol',        'Voleibol',          '#818CF8', 'volleyball', 11, 'equipo'),
  ('futbol-sala',     'Fútbol sala',       '#60A5FA', 'shirt',      12, 'equipo'),
  ('softbol',         'Softbol',           '#C4B5FD', 'disc',       13, 'equipo'),
  ('tenis',           'Tenis',             '#FDE68A', 'target',     14, 'raqueta'),
  ('padel',           'Pádel',             '#FDBA74', 'activity',   15, 'raqueta'),
  ('boxeo',           'Boxeo',             '#DC2626', 'hand-fist',  16, 'combate'),
  ('artes-marciales', 'Artes marciales',   '#94A3B8', 'swords',     17, 'combate'),
  ('otros',           'Otros deportes',    '#CBD5E1', 'trophy',     18, 'otros')
on conflict (slug) do update
  set name = excluded.name, color = excluded.color, icon = excluded.icon,
      sort_order = excluded.sort_order, category = excluded.category;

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
  ('lara-corre',            'Lara Corre',                   null,           null,                         false),
  ('lvbp',                  'LVBP — Liga Venezolana de Béisbol Profesional', null, null,                   false),
  ('futve',                 'Liga FUTVE',                   null,           null,                         false),
  ('spb',                   'Superliga Profesional de Baloncesto', null,    null,                         false),
  ('futbol-sala-carabobo',  'Liga de Fútbol Sala Carabobo', null,           null,                         false),
  ('padel-lecheria',        'Pádel Lechería Club',          null,           null,                         false),
  ('voley-playa-ne',        'Voleibol de Playa Nueva Esparta', null,        null,                         false),
  ('tenis-merida',          'Club de Tenis de Mérida',      null,           null,                         false),
  ('federacion-karate-ve',  'Karate Venezuela (ilustrativo)', null,         null,                         false),
  ('boxeo-amateur-ccs',     'Boxeo Amateur Caracas',        null,           null,                         false),
  ('comunidad-parque-este', 'Comunidad Parque del Este',    null,           null,                         false)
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
  ('Parque del Este Barquisimeto',        'Barquisimeto', 'Lara',             'Parque Zoológico y Botánico Bararida, Av. Libertador', 10.0700, -69.2950),
  ('Estadio Universitario de Caracas',    'Caracas',      'Distrito Capital', 'Ciudad Universitaria de Caracas (UCV)',           10.4893, -66.8897),
  ('Estadio Olímpico de la UCV',          'Caracas',      'Distrito Capital', 'Ciudad Universitaria de Caracas (UCV)',           10.4872, -66.8921),
  ('Poliedro de Caracas',                 'Caracas',      'Distrito Capital', 'Autopista Francisco Fajardo, El Valle',           10.4337, -66.9418),
  ('Estadio José Bernardo Pérez',         'Valencia',     'Carabobo',         'Valencia',                                        10.1782, -68.0065),
  ('Estadio Misael Delgado',              'Valencia',     'Carabobo',         'Valencia',                                        10.2036, -68.0071),
  ('Gimnasio Cerrado de Naguanagua',      'Valencia',     'Carabobo',         'Naguanagua',                                      10.2380, -68.0100),
  ('Estadio José Pérez Colmenares',       'Maracay',      'Aragua',           'Maracay',                                         10.2452, -67.5887),
  ('Estadio Antonio Herrera Gutiérrez',   'Barquisimeto', 'Lara',             'Barquisimeto',                                    10.0630, -69.2810),
  ('Estadio Alfonso Chico Carrasquel',    'Puerto La Cruz','Anzoátegui',      'Puerto La Cruz',                                  10.2178, -64.6296),
  ('Estadio Luis Aparicio El Grande',     'Maracaibo',    'Zulia',            'Maracaibo',                                       10.6733, -71.6336),
  ('Estadio Metropolitano de Mérida',     'Mérida',       'Mérida',           'Mérida',                                           8.6090, -71.1390),
  ('Complejo de Pádel Costa Azul',        'Lechería',     'Anzoátegui',       'Lechería',                                        10.1950, -64.6860),
  ('Playa El Agua',                       'Margarita',    'Nueva Esparta',    'Playa El Agua, isla de Margarita',                11.1380, -63.8440),
  ('Club de Tenis de Mérida',             'Mérida',       'Mérida',           'Mérida',                                           8.5950, -71.1500);

-- -----------------------------------------------------------------------------
-- Eventos (marcas/series) + ediciones + modalidades
-- Helper temporal para insertar edición + carreras a partir de slugs.
-- -----------------------------------------------------------------------------
create or replace function pg_temp.add_event(
  p_slug text, p_title text, p_sport text, p_organizer text, p_surface text,
  p_featured boolean, p_description text, p_format text default 'race'
) returns uuid language plpgsql as $$
declare v_id uuid;
begin
  insert into public.events (slug, title, description, sport_id, organizer_id, surface_type, is_featured, format)
  values (
    p_slug, p_title, p_description,
    (select id from public.sports where slug = p_sport),
    (select id from public.organizers where slug = p_organizer),
    p_surface, p_featured, p_format
  )
  returning id into v_id;
  return v_id;
end $$;

create or replace function pg_temp.add_edition(
  p_event_slug text, p_slug text, p_title text, p_venue text, p_starts_at timestamptz,
  p_registration_url text, p_races jsonb,
  p_status public.edition_status default 'published',
  p_verified_days_ago int default 2,
  p_home text default null, p_away text default null, p_round text default null
) returns uuid language plpgsql as $$
declare v_id uuid; v_race jsonb; v_i int := 0;
begin
  insert into public.event_editions (event_id, venue_id, slug, year, title, starts_at, registration_url, status, last_verified_at, home_team, away_team, round_label)
  values (
    (select id from public.events where slug = p_event_slug),
    (select id from public.venues where name = p_venue),
    p_slug, extract(year from p_starts_at at time zone 'America/Caracas')::int, p_title, p_starts_at,
    p_registration_url, p_status, now() - make_interval(days => p_verified_days_ago),
    p_home, p_away, p_round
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
  'Av. Río de Janeiro, Las Mercedes', '2026-11-29 06:00-04', 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":30},{"label":"21K","km":21.1,"usd":35,"notes":"Ref. tasa BCV del día de pago"}]');

select pg_temp.add_event('reto-impronta', 'Reto Impronta', 'running', 'hipereventos', 'asfalto', false,
  'Clásica ruta rápida por Las Mercedes y Chuao con circuito certificado, cronometraje con chip y medalla conmemorativa para todos los finishers.');
select pg_temp.add_edition('reto-impronta', 'reto-impronta-2026', 'Reto Impronta — 7ma Edición',
  'Av. Río de Janeiro, Las Mercedes', '2026-12-06 06:00-04', 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":35},{"label":"21K","km":21.1,"usd":45,"notes":"Ref. tasa BCV"}]');

select pg_temp.add_event('caracas-rock', 'Gatorade Caracas Rock', 'running', 'hipereventos', 'asfalto', false,
  'Carrera de 10K con bandas en vivo a lo largo del recorrido por la Av. Bolívar. Ambiente de concierto de principio a fin.');
-- Edición pasada: debe quedar oculta del feed (valida el orden cronológico estricto).
select pg_temp.add_edition('caracas-rock', 'caracas-rock-2026', 'XXV Gatorade Caracas Rock 10K',
  'Av. Bolívar, Caracas', '2026-10-04 06:30-04', 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":30}]', 'published', 60);
select pg_temp.add_edition('caracas-rock', 'caracas-rock-2027', 'XXVI Gatorade Caracas Rock 10K',
  'Av. Bolívar, Caracas', '2027-01-31 06:30-04', 'https://hipereventos.com',
  '[{"label":"5K","km":5,"usd":25},{"label":"10K","km":10,"usd":32}]');

select pg_temp.add_event('maraton-caf', 'Maratón CAF', 'running', 'hipereventos', 'asfalto', true,
  'El maratón de Caracas: 42K, 21K y 10K por las principales avenidas de la ciudad, con salida y llegada en Los Próceres. Clasificatoria y con amplio apoyo de hidratación.');
select pg_temp.add_edition('maraton-caf', 'maraton-caf-2027', 'Maratón CAF 2027',
  'Paseo Los Próceres', '2027-04-11 05:30-04', 'https://hipereventos.com',
  '[{"label":"10K","km":10,"usd":35},{"label":"21K","km":21.1,"usd":45},{"label":"42K","km":42.2,"usd":60,"notes":"Cuotas disponibles con el organizador"}]');

select pg_temp.add_event('corrida-navidena-valencia', 'Corrida Navideña Valencia', 'running', 'retos-venezuela', 'asfalto', false,
  'Carrera familiar de fin de año alrededor del Parque Fernando Peñalver. Disfraces navideños bienvenidos y categoría infantil.');
select pg_temp.add_edition('corrida-navidena-valencia', 'corrida-navidena-valencia-2026', 'Corrida Navideña Valencia 10K',
  'Parque Fernando Peñalver', '2026-12-13 06:30-04', 'https://retosvenezuela.com',
  '[{"label":"5K","km":5,"usd":20},{"label":"10K","km":10,"usd":25,"notes":"Precio en USD con referencia en Bs"}]');

select pg_temp.add_event('lecheria-10k', 'Lechería 10K Costa Azul', 'running', 'lecheria-endurance', 'asfalto', false,
  'Ruta plana frente al mar por la Av. Principal de Lechería hasta El Morro. Ideal para buscar marca personal en 10K.');
select pg_temp.add_edition('lecheria-10k', 'lecheria-10k-2027', 'Lechería 10K Costa Azul 2027',
  'Av. Principal de Lechería', '2027-01-10 06:00-04', null,
  '[{"label":"5K","km":5,"usd":20},{"label":"10K","km":10,"usd":28}]');

select pg_temp.add_event('media-maraton-del-lago', 'Media Maratón del Lago', 'running', 'zulia-runners', 'asfalto', false,
  'Media maratón con vista al Lago de Maracaibo, salida temprana para evitar el calor y recorrido por la Vereda y la Av. El Milagro.');
select pg_temp.add_edition('media-maraton-del-lago', 'media-maraton-del-lago-2027', 'Media Maratón del Lago 2027',
  'Vereda del Lago', '2027-02-14 05:30-04', null,
  '[{"label":"5K","km":5,"usd":15},{"label":"10K","km":10,"usd":22},{"label":"21K","km":21.1,"usd":30}]');

select pg_temp.add_event('5k-solidario-parque-del-este', '5K Solidario Parque del Este', 'running', 'corre-por-todos', 'asfalto', false,
  'Carrera recreativa gratuita a beneficio de la recolección de juguetes de diciembre. Lleva un juguete nuevo y sin envolver.');
select pg_temp.add_edition('5k-solidario-parque-del-este', '5k-solidario-parque-del-este-2026', '5K Solidario Parque del Este',
  'Parque del Este', '2026-12-20 07:00-04', null,
  '[{"label":"5K","km":5,"free":true,"notes":"Gratis · trae un juguete nuevo"}]');

select pg_temp.add_event('barquisimeto-15k-crepuscular', 'Barquisimeto 15K Crepuscular', 'running', 'lara-corre', 'asfalto', false,
  'Carrera al atardecer en la ciudad crepuscular, con salida y llegada en el Parque del Este de Barquisimeto.');
select pg_temp.add_edition('barquisimeto-15k-crepuscular', 'barquisimeto-15k-crepuscular-2027', 'Barquisimeto 15K Crepuscular',
  'Parque del Este Barquisimeto', '2027-01-23 17:00-04', null,
  '[{"label":"10K","km":10,"usd":20},{"label":"15K","km":15,"usd":25}]');

-- Trail -----------------------------------------------------------------------
select pg_temp.add_event('verticalrun-nocturna', 'VerticalRUN Nocturna', 'trail', 'retos-venezuela', 'trail', false,
  'Subida nocturna al Waraira Repano desde Sabas Nieves con frontal obligatoria. Desnivel exigente y vista de Caracas iluminada.');
select pg_temp.add_edition('verticalrun-nocturna', 'verticalrun-nocturna-2026', 'VerticalRUN Nocturna — Waraira Repano',
  'Sabas Nieves, Waraira Repano', '2026-12-04 17:30-04', 'https://retosvenezuela.com',
  '[{"label":"7K","km":7,"usd":30,"notes":"Frontal obligatoria"},{"label":"14K","km":14,"usd":40,"notes":"Frontal obligatoria"}]');

select pg_temp.add_event('ultra-trail-sierra-nevada', 'Ultra Trail Sierra de La Culata', 'trail', 'andes-trail', 'trail', false,
  'Trail de alta montaña en los Andes merideños con pasos sobre los 3.500 m. Requiere experiencia previa en montaña para 50K y 80K.');
select pg_temp.add_edition('ultra-trail-sierra-nevada', 'ultra-trail-la-culata-2027', 'Ultra Trail Sierra de La Culata 2027',
  'La Culata, Sierra Nevada', '2027-04-24 05:00-04', null,
  '[{"label":"21K","km":21,"usd":45},{"label":"50K","km":50,"usd":70},{"label":"80K","km":80,"usd":95,"notes":"Material obligatorio de montaña"}]');

-- Hyrox / Funcional -----------------------------------------------------------
select pg_temp.add_event('funcional-open-valencia', 'Funcional Open Valencia', 'hyrox', 'funcional-open-ve', 'indoor', false,
  'Competencia de fitness funcional en formato 8 × 1 km de carrera + 8 estaciones (sled, remo, wall balls). Categorías individual, dobles y relevo.');
select pg_temp.add_edition('funcional-open-valencia', 'funcional-open-valencia-2027', 'Funcional Open Valencia 2027',
  'Forum de Valencia', '2027-01-16 08:00-04', null,
  '[{"label":"Individual","km":8,"usd":70},{"label":"Dobles","km":8,"usd":60,"notes":"Precio por persona"},{"label":"Relevo x4","km":8,"usd":45,"notes":"Precio por persona"}]');

select pg_temp.add_event('desafio-funcional-caracas', 'Desafío Funcional Caracas', 'hyrox', 'funcional-open-ve', 'indoor', false,
  'Formato híbrido de carrera y estaciones funcionales en Caracas. Ideal como primera experiencia competitiva para atletas de box.');
select pg_temp.add_edition('desafio-funcional-caracas', 'desafio-funcional-caracas-2027', 'Desafío Funcional Caracas 2027',
  'Parque del Este', '2027-02-27 08:00-04', null,
  '[{"label":"Individual","km":8,"usd":65},{"label":"Dobles","km":8,"usd":55,"notes":"Precio por persona"}]');

-- Ciclismo --------------------------------------------------------------------
select pg_temp.add_event('gran-fondo-merida', 'Gran Fondo Mérida', 'ciclismo', 'andes-bike', 'asfalto', false,
  'Ruta de ruta por la Trasandina con salida desde la Plaza Bolívar de Mérida. Medio fondo y gran fondo con abastecimiento cada 25 km.');
select pg_temp.add_edition('gran-fondo-merida', 'gran-fondo-merida-2027', 'Gran Fondo Mérida 2027',
  'Plaza Bolívar de Mérida', '2027-03-07 06:30-04', null,
  '[{"label":"Medio Fondo","km":60,"usd":30},{"label":"Gran Fondo","km":110,"usd":45}]');

select pg_temp.add_event('pedalada-nocturna-caracas', 'Pedalada Nocturna Caracas', 'ciclismo', 'rueda-libre-caracas', 'asfalto', false,
  'Rodada recreativa nocturna y gratuita por Los Próceres. Casco y luces obligatorias; ritmo tranquilo y apto para todo público.');
select pg_temp.add_edition('pedalada-nocturna-caracas', 'pedalada-nocturna-caracas-2026-12', 'Pedalada Nocturna Caracas — Diciembre',
  'Paseo Los Próceres', '2026-12-11 19:30-04', null,
  '[{"label":"Recreativa 20K","km":20,"free":true,"notes":"Gratis · casco y luces obligatorias"}]');

-- Triatlón --------------------------------------------------------------------
-- Triatlón: distance_km NULL (la suma de disciplinas no es comparable con distancias de carrera).
select pg_temp.add_event('triatlon-sprint-lecheria', 'Triatlón de Lechería', 'triatlon', 'lecheria-endurance', 'mixto', false,
  'Natación en la bahía de El Morro, ciclismo por la Av. Principal y carrera a pie frente al mar. Distancias sprint y olímpica.');
select pg_temp.add_edition('triatlon-sprint-lecheria', 'triatlon-lecheria-2027', 'Triatlón de Lechería 2027',
  'El Morro, Lechería', '2027-02-21 06:30-04', null,
  '[{"label":"Sprint","usd":55,"notes":"750 m · 20 km · 5 km"},{"label":"Olímpico","usd":80,"notes":"1,5 km · 40 km · 10 km"}]');

-- Natación --------------------------------------------------------------------
select pg_temp.add_event('travesia-naiguata', 'Travesía Aguas Abiertas Naiguatá', 'natacion', 'litoral-aguas-abiertas', 'aguas_abiertas', false,
  'Travesía de aguas abiertas en el litoral central con boyas cada 250 m, kayaks de seguridad y gorro oficial incluido.');
select pg_temp.add_edition('travesia-naiguata', 'travesia-naiguata-2027', 'Travesía Aguas Abiertas Naiguatá 2027',
  'Playa Los Ángeles, Naiguatá', '2027-03-14 07:30-04', null,
  '[{"label":"1,5K","km":1.5,"usd":25},{"label":"3K","km":3,"usd":35}]');

-- Béisbol · LVBP ----------------------------------------------------------------
-- En un partido, event_races = ENTRADAS (General, Preferencial…). Calendario ilustrativo.
select pg_temp.add_event('lvbp-2026-27', 'LVBP 2026-27', 'beisbol', 'lvbp', 'estadio', false,
  'Temporada regular de la Liga Venezolana de Béisbol Profesional. Ocho equipos, juegos casi todas las noches y entradas en la taquilla de cada estadio.', 'match');
select pg_temp.add_edition('lvbp-2026-27', 'leones-vs-tiburones-2026-11-25', 'Leones del Caracas vs Tiburones de La Guaira',
  'Estadio Universitario de Caracas', '2026-11-25 19:00-04', null,
  '[{"label":"General","usd":5},{"label":"Preferencial","usd":12},{"label":"Palco","usd":25,"notes":"Incluye estacionamiento"}]',
  'published', 2, 'Leones del Caracas', 'Tiburones de La Guaira', 'Jornada 14');
select pg_temp.add_edition('lvbp-2026-27', 'magallanes-vs-tigres-2026-11-27', 'Navegantes del Magallanes vs Tigres de Aragua',
  'Estadio José Bernardo Pérez', '2026-11-27 19:00-04', null,
  '[{"label":"General","usd":4},{"label":"Preferencial","usd":10}]',
  'published', 2, 'Navegantes del Magallanes', 'Tigres de Aragua', 'Jornada 15');
select pg_temp.add_edition('lvbp-2026-27', 'cardenales-vs-aguilas-2026-11-28', 'Cardenales de Lara vs Águilas del Zulia',
  'Estadio Antonio Herrera Gutiérrez', '2026-11-28 18:30-04', null,
  '[{"label":"General","usd":4},{"label":"Preferencial","usd":10}]',
  'published', 2, 'Cardenales de Lara', 'Águilas del Zulia', 'Jornada 15');
select pg_temp.add_edition('lvbp-2026-27', 'caribes-vs-bravos-2026-12-02', 'Caribes de Anzoátegui vs Bravos de Margarita',
  'Estadio Alfonso Chico Carrasquel', '2026-12-02 19:00-04', null,
  '[{"label":"General","usd":4},{"label":"Preferencial","usd":9}]',
  'published', 2, 'Caribes de Anzoátegui', 'Bravos de Margarita', 'Jornada 16');

select pg_temp.add_event('lvbp-clasico', 'El Clásico: Leones vs Magallanes', 'beisbol', 'lvbp', 'estadio', true,
  'La rivalidad más grande del béisbol venezolano. Leones del Caracas recibe a los Navegantes del Magallanes en el Universitario.', 'match');
select pg_temp.add_edition('lvbp-clasico', 'leones-vs-magallanes-clasico-2026-12-05', 'Leones del Caracas vs Navegantes del Magallanes',
  'Estadio Universitario de Caracas', '2026-12-05 19:00-04', null,
  '[{"label":"General","usd":8},{"label":"Preferencial","usd":18},{"label":"Palco","usd":35,"notes":"Incluye estacionamiento"}]',
  'published', 1, 'Leones del Caracas', 'Navegantes del Magallanes', 'Jornada 17 · El Clásico');

-- Fútbol · Liga FUTVE ------------------------------------------------------------
select pg_temp.add_event('futve-2026', 'Liga FUTVE', 'futbol', 'futve', 'estadio', false,
  'Primera división del fútbol venezolano. Entradas en la taquilla del estadio local; los horarios pueden variar por transmisión.', 'match');
select pg_temp.add_edition('futve-2026', 'caracas-fc-vs-dlg-2026-11-29', 'Caracas FC vs Deportivo La Guaira',
  'Estadio Olímpico de la UCV', '2026-11-29 16:00-04', null,
  '[{"label":"General","usd":3},{"label":"Tribuna","usd":8}]',
  'published', 2, 'Caracas FC', 'Deportivo La Guaira', 'Jornada 18');
select pg_temp.add_edition('futve-2026', 'carabobo-vs-zamora-2026-11-29', 'Carabobo FC vs Zamora FC',
  'Estadio Misael Delgado', '2026-11-29 18:15-04', null,
  '[{"label":"General","usd":3},{"label":"Tribuna","usd":7}]',
  'published', 2, 'Carabobo FC', 'Zamora FC', 'Jornada 18');
select pg_temp.add_edition('futve-2026', 'estudiantes-vs-tachira-2026-12-06', 'Estudiantes de Mérida vs Deportivo Táchira',
  'Estadio Metropolitano de Mérida', '2026-12-06 15:00-04', null,
  '[{"label":"General","usd":3},{"label":"Tribuna","usd":6}]',
  'published', 2, 'Estudiantes de Mérida', 'Deportivo Táchira', 'Jornada 19 · Clásico andino');

-- Baloncesto · Superliga ---------------------------------------------------------
select pg_temp.add_event('spb-2026', 'Superliga Profesional de Baloncesto', 'baloncesto', 'spb', 'indoor', false,
  'La liga profesional de baloncesto de Venezuela. Partidos entre semana por la noche, con entrada general y localidades preferenciales.', 'match');
select pg_temp.add_edition('spb-2026', 'trotamundos-vs-guaiqueries-2026-12-03', 'Trotamundos de Carabobo vs Guaiqueríes de Margarita',
  'Gimnasio Cerrado de Naguanagua', '2026-12-03 19:30-04', null,
  '[{"label":"General","usd":4},{"label":"Preferencial","usd":10}]',
  'published', 2, 'Trotamundos de Carabobo', 'Guaiqueríes de Margarita', 'Jornada 9');
select pg_temp.add_edition('spb-2026', 'cocodrilos-vs-gigantes-2026-12-10', 'Cocodrilos de Caracas vs Gigantes de Guayana',
  'Poliedro de Caracas', '2026-12-10 19:00-04', null,
  '[{"label":"General","usd":5},{"label":"Preferencial","usd":12}]',
  'published', 2, 'Cocodrilos de Caracas', 'Gigantes de Guayana', 'Jornada 10');

-- Torneos y copas (inscripción por equipo / pareja) --------------------------------
select pg_temp.add_event('copa-futbol-sala-valencia', 'Copa de Fútbol Sala Valencia', 'futbol-sala', 'futbol-sala-carabobo', 'cancha', false,
  'Torneo de fútbol sala en formato de grupos y eliminación directa. Cada equipo juega mínimo tres partidos. Inscripción por equipo, con árbitros y balón oficial.', 'tournament');
select pg_temp.add_edition('copa-futbol-sala-valencia', 'copa-futbol-sala-valencia-2027', 'Copa de Fútbol Sala Valencia 2027',
  'Gimnasio Cerrado de Naguanagua', '2027-01-17 08:00-04', null,
  '[{"label":"Libre masculino","usd":120,"notes":"Por equipo"},{"label":"Libre femenino","usd":100,"notes":"Por equipo"},{"label":"Sub-17","usd":80,"notes":"Por equipo"}]');

select pg_temp.add_event('open-padel-lecheria', 'Open de Pádel Lechería', 'padel', 'padel-lecheria', 'cancha', false,
  'Torneo de pádel por parejas y categorías, con fase de grupos y cuadro final el domingo. Pelotas oficiales y premiación.', 'tournament');
select pg_temp.add_edition('open-padel-lecheria', 'open-padel-lecheria-2027', 'Open de Pádel Lechería 2027',
  'Complejo de Pádel Costa Azul', '2027-01-24 08:00-04', null,
  '[{"label":"3ra categoría","usd":40,"notes":"Por pareja"},{"label":"4ta categoría","usd":40,"notes":"Por pareja"},{"label":"Mixto","usd":45,"notes":"Por pareja"}]');

select pg_temp.add_event('voley-playa-margarita', 'Torneo de Voleibol de Playa Margarita', 'voleibol', 'voley-playa-ne', 'arena', false,
  'Torneo de dúos en las canchas de arena de Playa El Agua. Categorías masculina y femenina, con premiación y música.', 'tournament');
select pg_temp.add_edition('voley-playa-margarita', 'voley-playa-margarita-2027', 'Torneo de Voleibol de Playa Margarita 2027',
  'Playa El Agua', '2027-02-06 09:00-04', null,
  '[{"label":"Dúos masculino","usd":30,"notes":"Por dúo"},{"label":"Dúos femenino","usd":30,"notes":"Por dúo"}]');

select pg_temp.add_event('abierto-tenis-merida', 'Abierto de Tenis de Mérida', 'tenis', 'tenis-merida', 'cancha', false,
  'Torneo abierto en canchas de arcilla a más de 1.500 m de altura. Individuales y dobles por categorías.', 'tournament');
select pg_temp.add_edition('abierto-tenis-merida', 'abierto-tenis-merida-2027', 'Abierto de Tenis de Mérida 2027',
  'Club de Tenis de Mérida', '2027-02-13 08:00-04', null,
  '[{"label":"Singles libre","usd":25},{"label":"Dobles","usd":40,"notes":"Por pareja"}]');

select pg_temp.add_event('copa-softbol-carabobo', 'Copa de Softbol Carabobo', 'softbol', 'futbol-sala-carabobo', 'estadio', false,
  'Torneo de softbol mixto con equipos de toda la región central. Inscripción por equipo con tope de 14 jugadores.', 'tournament');
select pg_temp.add_edition('copa-softbol-carabobo', 'copa-softbol-carabobo-2027', 'Copa de Softbol Carabobo 2027',
  'Estadio José Bernardo Pérez', '2027-03-06 08:00-04', null,
  '[{"label":"Equipo mixto","usd":150,"notes":"Por equipo"}]');

select pg_temp.add_event('campeonato-karate-nacional', 'Campeonato Nacional de Karate', 'artes-marciales', 'federacion-karate-ve', 'indoor', false,
  'Competencia de kata y kumite por edades y cinturones. Inscripción individual con la academia.', 'tournament');
select pg_temp.add_edition('campeonato-karate-nacional', 'campeonato-karate-nacional-2027', 'Campeonato Nacional de Karate 2027',
  'Poliedro de Caracas', '2027-03-20 08:00-04', null,
  '[{"label":"Kata individual","usd":20,"notes":"Por atleta"},{"label":"Kumite","usd":25,"notes":"Por atleta"}]');

select pg_temp.add_event('mundialito-parque-este', 'Mundialito Comunitario', 'futbol-sala', 'comunidad-parque-este', 'cancha', false,
  'Torneo comunitario gratuito de fútbol sala entre vecinos y comunidades. Cupos limitados por orden de inscripción.', 'tournament');
select pg_temp.add_edition('mundialito-parque-este', 'mundialito-parque-este-2026-12', 'Mundialito Comunitario — Diciembre',
  'Parque del Este', '2026-12-12 08:00-04', null,
  '[{"label":"Equipos de 5","free":true,"notes":"Inscripción gratuita"}]');

-- Función de boxeo: entradas, sin equipos (formato partido con cartelera).
select pg_temp.add_event('velada-boxeo-caracas', 'Velada de Boxeo Amateur', 'boxeo', 'boxeo-amateur-ccs', 'indoor', false,
  'Cartelera de peleas amateur con púgiles de Caracas y Miranda. Entradas en la puerta del Poliedro.', 'match');
select pg_temp.add_edition('velada-boxeo-caracas', 'velada-boxeo-caracas-2027-02', 'Velada de Boxeo Amateur — Caracas',
  'Poliedro de Caracas', '2027-02-20 18:00-04', null,
  '[{"label":"General","usd":5},{"label":"Ring side","usd":20}]',
  'published', 2, null, null, 'Cartelera de 8 peleas');

-- Edición en borrador: NO debe ser visible para anon (valida RLS).
select pg_temp.add_edition('maraton-caf', 'maraton-caf-2028-borrador', 'Maratón CAF 2028',
  'Paseo Los Próceres', '2028-04-09 05:30-04', null,
  '[{"label":"42K","km":42.2,"usd":65}]', 'draft');

-- -----------------------------------------------------------------------------
-- Run Clubs (sesiones semanales gratuitas)
-- -----------------------------------------------------------------------------
create or replace function pg_temp.add_group(
  p_sport text, p_slug text, p_title text, p_description text, p_day int, p_time time,
  p_meeting text, p_city text, p_state text, p_lat double precision, p_lng double precision,
  p_pace text, p_distance text
) returns void language sql as $$
  insert into public.recurring_sessions
    (sport_id, slug, title, description, day_of_week, start_time, meeting_point, city, state, lat, lng, pace_info, distance_label)
  values
    ((select id from public.sports where slug = p_sport), p_slug, p_title, p_description, p_day, p_time,
     p_meeting, p_city, p_state, p_lat, p_lng, p_pace, p_distance);
$$;

-- Run clubs
select pg_temp.add_group('run-clubs', 'pace-0-run', 'Pace 0 Run',
  'Shakeout nocturno de mitad de semana. Nadie se queda atrás: el grupo espera en cada vuelta.',
  4, '18:30', 'Plaza Francia, Altamira', 'Caracas', 'Miranda', 10.4964, -66.8494, 'Todos los ritmos', '5K');
select pg_temp.add_group('run-clubs', 'parque-del-este-runners', 'Parque del Este Runners',
  'Fondo de sábado dentro del Parque del Este con grupos por ritmo y estiramiento al final.',
  6, '06:00', 'Entrada principal, Parque del Este', 'Caracas', 'Miranda', 10.4943, -66.8370, 'Grupos de 5:00 a 7:30 min/km', '10K fondo');
select pg_temp.add_group('run-clubs', 'avila-trail-club', 'Ávila Trail Club',
  'Subida dominical a Sabas Nieves para iniciarse en montaña. Lleva agua y calzado con agarre.',
  0, '06:30', 'Puesto de guardaparques Sabas Nieves', 'Caracas', 'Miranda', 10.5100, -66.8470, 'Ritmo conversacional, caminata permitida', '6K trail');
select pg_temp.add_group('run-clubs', 'valencia-night-runners', 'Valencia Night Runners',
  'Rodaje nocturno por el Parque Negra Hipólita con chalecos reflectivos y regreso en grupo.',
  2, '19:00', 'Parque Negra Hipólita, Av. Bolívar Norte', 'Valencia', 'Carabobo', 10.2080, -68.0010, 'Todos los ritmos', '6K');
select pg_temp.add_group('run-clubs', 'lecheria-run-club', 'Lechería Run Club',
  'Atardecer frente al mar desde Playa Lido hasta El Morro, con opción de chapuzón al final.',
  3, '18:00', 'Av. Principal de Lechería, Playa Lido', 'Lechería', 'Anzoátegui', 10.1930, -64.6930, 'Grupos de 5:30 y 6:30 min/km', '5–8K');
select pg_temp.add_group('run-clubs', 'vereda-runners-maracaibo', 'Vereda Runners Maracaibo',
  'Rodaje de lunes por la Vereda del Lago para arrancar la semana. Hidratación compartida.',
  1, '18:00', 'Vereda del Lago, entrada Av. El Milagro', 'Maracaibo', 'Zulia', 10.6780, -71.6070, 'Todos los ritmos', '6K');
select pg_temp.add_group('run-clubs', 'merida-run-club', 'Mérida Run Club',
  'Sábados de altura por el centro de Mérida con subida opcional. Ideal para ganar fondo.',
  6, '07:00', 'Plaza Bolívar de Mérida', 'Mérida', 'Mérida', 8.5980, -71.1440, 'Todos los ritmos', '8K');

-- Grupos de otros deportes
select pg_temp.add_group('futbol', 'pichanga-de-los-martes', 'Pichanga de los Martes',
  'Fútbol 5 informal en cancha sintética: se arman los equipos al llegar y se rota cada 15 minutos.',
  2, '19:30', 'Cancha de Los Chaguaramos, UCV', 'Caracas', 'Distrito Capital', 10.4870, -66.8930, 'Nivel intermedio', 'Fútbol 5');
select pg_temp.add_group('baloncesto', 'cancha-libre-parque-del-este', 'Cancha Libre Parque del Este',
  'Baloncesto 3x3 de sábado por la tarde. El que gana se queda en la cancha.',
  6, '16:00', 'Canchas del Parque del Este', 'Caracas', 'Miranda', 10.4938, -66.8352, 'Todos los niveles', '3x3');
select pg_temp.add_group('voleibol', 'voley-playa-lido', 'Voley de Playa Lido',
  'Dobles y 4x4 los domingos en la mañana. Hay redes montadas; trae tu agua y protector solar.',
  0, '09:00', 'Playa Lido', 'Lechería', 'Anzoátegui', 10.1960, -64.6920, 'Principiantes y avanzados', 'Dobles y 4x4');
select pg_temp.add_group('padel', 'padel-social-valencia', 'Pádel Social Valencia',
  'Americano de miércoles para conocer jugadores de tu nivel. Se reserva la cancha entre todos.',
  3, '19:00', 'Club de pádel, Naguanagua', 'Valencia', 'Carabobo', 10.2330, -68.0090, 'Nivel 3ra y 4ta', 'Americano');
select pg_temp.add_group('softbol', 'softbol-lento-los-proceres', 'Softbol Lento Los Próceres',
  'Softbol recreativo mixto para sábados en la mañana. Se presta equipo a quien no tenga.',
  6, '08:00', 'Campos de Los Próceres', 'Caracas', 'Distrito Capital', 10.4620, -66.8880, 'Mixto, todos los niveles', 'Softbol lento');

commit;
