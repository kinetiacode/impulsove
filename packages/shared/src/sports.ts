/** Catálogo de deportes. Debe coincidir con `supabase/seed.sql` (tabla `sports`). */

export const SPORT_SLUGS = [
  'running',
  'trail',
  'hyrox',
  'ciclismo',
  'triatlon',
  'natacion',
  'run-clubs',
  'otros',
] as const;

export type SportSlug = (typeof SPORT_SLUGS)[number];

export interface SportMeta {
  slug: SportSlug;
  name: string;
  /** Etiqueta corta en mayúsculas para badges. */
  badge: string;
  color: string;
  /** Texto legible sobre `color`. */
  onColor: string;
  /** Nombre de icono lucide (mobile: lucide-react-native, web: lucide-react). */
  icon: string;
  sortOrder: number;
}

export const SPORTS: Record<SportSlug, SportMeta> = {
  running: { slug: 'running', name: 'Running', badge: 'RUNNING', color: '#FF5A1F', onColor: '#0D0F12', icon: 'footprints', sortOrder: 1 },
  trail: { slug: 'trail', name: 'Trail', badge: 'TRAIL', color: '#3DBE6A', onColor: '#0D0F12', icon: 'mountain', sortOrder: 2 },
  // Slug histórico `hyrox`; el nombre visible es genérico porque HYROX es una marca registrada.
  hyrox: { slug: 'hyrox', name: 'Funcional', badge: 'FUNCIONAL', color: '#EF4444', onColor: '#0D0F12', icon: 'dumbbell', sortOrder: 3 },
  ciclismo: { slug: 'ciclismo', name: 'Ciclismo', badge: 'CICLISMO', color: '#FFC21A', onColor: '#0D0F12', icon: 'bike', sortOrder: 4 },
  triatlon: { slug: 'triatlon', name: 'Triatlón', badge: 'TRIATLÓN', color: '#FF7A90', onColor: '#0D0F12', icon: 'medal', sortOrder: 5 },
  natacion: { slug: 'natacion', name: 'Natación', badge: 'NATACIÓN', color: '#2DD4BF', onColor: '#0D0F12', icon: 'waves', sortOrder: 6 },
  'run-clubs': { slug: 'run-clubs', name: 'Run Clubs', badge: 'RUN CLUB', color: '#C8F135', onColor: '#0D0F12', icon: 'users', sortOrder: 7 },
  otros: { slug: 'otros', name: 'Otros', badge: 'OTROS', color: '#8B93A1', onColor: '#0D0F12', icon: 'trophy', sortOrder: 8 },
};

export const SPORT_LIST: SportMeta[] = Object.values(SPORTS).sort((a, b) => a.sortOrder - b.sortOrder);

export function isSportSlug(value: string): value is SportSlug {
  return (SPORT_SLUGS as readonly string[]).includes(value);
}

export function getSport(slug: string | null | undefined): SportMeta {
  return slug && isSportSlug(slug) ? SPORTS[slug] : SPORTS.otros;
}

export const SURFACE_TYPES = ['asfalto', 'trail', 'pista', 'indoor', 'aguas_abiertas', 'mixto'] as const;
export type SurfaceType = (typeof SURFACE_TYPES)[number];

export const SURFACE_LABELS: Record<SurfaceType, string> = {
  asfalto: 'Asfalto',
  trail: 'Trail',
  pista: 'Pista',
  indoor: 'Indoor',
  aguas_abiertas: 'Aguas abiertas',
  mixto: 'Mixto',
};
