/** Catálogo de deportes. Debe coincidir con `supabase/seed.sql` (tabla `sports`). */

export const SPORT_SLUGS = [
  'running',
  'trail',
  'hyrox',
  'ciclismo',
  'triatlon',
  'natacion',
  'run-clubs',
  'futbol',
  'beisbol',
  'baloncesto',
  'voleibol',
  'futbol-sala',
  'softbol',
  'tenis',
  'padel',
  'boxeo',
  'artes-marciales',
  'otros',
] as const;

export type SportSlug = (typeof SPORT_SLUGS)[number];

export const SPORT_CATEGORIES = ['resistencia', 'equipo', 'raqueta', 'combate', 'otros'] as const;
export type SportCategory = (typeof SPORT_CATEGORIES)[number];

export const CATEGORY_META: Record<SportCategory, { label: string; long: string }> = {
  resistencia: { label: 'Resistencia', long: 'Carreras y resistencia' },
  equipo: { label: 'Equipo', long: 'Deportes de equipo' },
  raqueta: { label: 'Raqueta', long: 'Tenis y pádel' },
  combate: { label: 'Combate', long: 'Boxeo y artes marciales' },
  otros: { label: 'Otros', long: 'Otros deportes' },
};

export interface SportMeta {
  slug: SportSlug;
  name: string;
  /** Etiqueta corta en mayúsculas para badges. */
  badge: string;
  color: string;
  /** Texto legible sobre `color`. */
  onColor: string;
  /** Nombre de icono lucide (kebab-case; mobile: lucide-react-native, web: lucide-react). */
  icon: string;
  category: SportCategory;
  sortOrder: number;
}

const DARK = '#0D0F12';

export const SPORTS: Record<SportSlug, SportMeta> = {
  running: { slug: 'running', name: 'Running', badge: 'RUNNING', color: '#FF5A1F', onColor: DARK, icon: 'footprints', category: 'resistencia', sortOrder: 1 },
  trail: { slug: 'trail', name: 'Trail', badge: 'TRAIL', color: '#3DBE6A', onColor: DARK, icon: 'mountain', category: 'resistencia', sortOrder: 2 },
  hyrox: { slug: 'hyrox', name: 'Hyrox / Funcional', badge: 'HYROX', color: '#EF4444', onColor: DARK, icon: 'dumbbell', category: 'resistencia', sortOrder: 3 },
  ciclismo: { slug: 'ciclismo', name: 'Ciclismo', badge: 'CICLISMO', color: '#FFC21A', onColor: DARK, icon: 'bike', category: 'resistencia', sortOrder: 4 },
  triatlon: { slug: 'triatlon', name: 'Triatlón', badge: 'TRIATLÓN', color: '#FF7A90', onColor: DARK, icon: 'medal', category: 'resistencia', sortOrder: 5 },
  natacion: { slug: 'natacion', name: 'Natación', badge: 'NATACIÓN', color: '#2DD4BF', onColor: DARK, icon: 'waves', category: 'resistencia', sortOrder: 6 },
  'run-clubs': { slug: 'run-clubs', name: 'Run Clubs', badge: 'RUN CLUB', color: '#C8F135', onColor: DARK, icon: 'users', category: 'resistencia', sortOrder: 7 },
  futbol: { slug: 'futbol', name: 'Fútbol', badge: 'FÚTBOL', color: '#3B82F6', onColor: DARK, icon: 'goal', category: 'equipo', sortOrder: 8 },
  beisbol: { slug: 'beisbol', name: 'Béisbol', badge: 'BÉISBOL', color: '#A78BFA', onColor: DARK, icon: 'diamond', category: 'equipo', sortOrder: 9 },
  baloncesto: { slug: 'baloncesto', name: 'Baloncesto', badge: 'BALONCESTO', color: '#E879F9', onColor: DARK, icon: 'circle-dot', category: 'equipo', sortOrder: 10 },
  voleibol: { slug: 'voleibol', name: 'Voleibol', badge: 'VOLEIBOL', color: '#818CF8', onColor: DARK, icon: 'volleyball', category: 'equipo', sortOrder: 11 },
  'futbol-sala': { slug: 'futbol-sala', name: 'Fútbol sala', badge: 'FÚTBOL SALA', color: '#60A5FA', onColor: DARK, icon: 'shirt', category: 'equipo', sortOrder: 12 },
  softbol: { slug: 'softbol', name: 'Softbol', badge: 'SOFTBOL', color: '#C4B5FD', onColor: DARK, icon: 'disc', category: 'equipo', sortOrder: 13 },
  tenis: { slug: 'tenis', name: 'Tenis', badge: 'TENIS', color: '#FDE68A', onColor: DARK, icon: 'target', category: 'raqueta', sortOrder: 14 },
  padel: { slug: 'padel', name: 'Pádel', badge: 'PÁDEL', color: '#FDBA74', onColor: DARK, icon: 'activity', category: 'raqueta', sortOrder: 15 },
  boxeo: { slug: 'boxeo', name: 'Boxeo', badge: 'BOXEO', color: '#DC2626', onColor: '#FFFFFF', icon: 'hand-fist', category: 'combate', sortOrder: 16 },
  'artes-marciales': { slug: 'artes-marciales', name: 'Artes marciales', badge: 'ARTES MARCIALES', color: '#94A3B8', onColor: DARK, icon: 'swords', category: 'combate', sortOrder: 17 },
  otros: { slug: 'otros', name: 'Otros deportes', badge: 'OTROS', color: '#CBD5E1', onColor: DARK, icon: 'trophy', category: 'otros', sortOrder: 18 },
};

export const SPORT_LIST: SportMeta[] = Object.values(SPORTS).sort((a, b) => a.sortOrder - b.sortOrder);

export function isSportSlug(value: string): value is SportSlug {
  return (SPORT_SLUGS as readonly string[]).includes(value);
}

export function getSport(slug: string | null | undefined): SportMeta {
  return slug && isSportSlug(slug) ? SPORTS[slug] : SPORTS.otros;
}

/** Deportes de una categoría, en orden de catálogo. */
export function sportsInCategory(category: SportCategory): SportMeta[] {
  return SPORT_LIST.filter((s) => s.category === category);
}

export function sportSlugsInCategory(category: SportCategory): SportSlug[] {
  return sportsInCategory(category).map((s) => s.slug);
}

/** Catálogo agrupado por categoría (para selectores con encabezados). */
export function groupedSports(): { category: SportCategory; label: string; sports: SportMeta[] }[] {
  return SPORT_CATEGORIES.map((category) => ({
    category,
    label: CATEGORY_META[category].long,
    sports: sportsInCategory(category),
  })).filter((g) => g.sports.length > 0);
}

export const SURFACE_TYPES = [
  'asfalto',
  'trail',
  'pista',
  'indoor',
  'aguas_abiertas',
  'mixto',
  'cesped',
  'cancha',
  'arena',
  'estadio',
] as const;
export type SurfaceType = (typeof SURFACE_TYPES)[number];

export const SURFACE_LABELS: Record<SurfaceType, string> = {
  asfalto: 'Asfalto',
  trail: 'Trail',
  pista: 'Pista',
  indoor: 'Indoor',
  aguas_abiertas: 'Aguas abiertas',
  mixto: 'Mixto',
  cesped: 'Césped',
  cancha: 'Cancha',
  arena: 'Arena',
  estadio: 'Estadio',
};
