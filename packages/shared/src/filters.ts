import type { Database } from './database.types';
import { statesForCities } from './geo';
import { sportSlugsInCategory, type SportCategory, type SportSlug } from './sports';

export const COST_OPTIONS = [
  { value: 'all', label: 'Todos' },
  { value: 'free', label: 'Gratis' },
  { value: 'paid', label: 'Pagos' },
] as const;
export type CostFilter = (typeof COST_OPTIONS)[number]['value'];

/** Buckets de distancia — mismos valores que `public.distances_match_buckets`. */
export const DISTANCE_BUCKETS = [
  { value: '5k', label: '≤ 5K' },
  { value: '10k', label: '10K' },
  { value: '15-21k', label: '15K – 21K' },
  { value: '42k', label: '42K' },
  { value: 'ultra', label: 'Ultra' },
] as const;
export type DistanceBucket = (typeof DISTANCE_BUCKETS)[number]['value'];

export const DATE_RANGES = [
  { value: 'any', label: 'Cualquier fecha' },
  { value: 'weekend', label: 'Este fin de semana' },
  { value: 'month', label: 'Este mes' },
  { value: '3months', label: 'Próximos 3 meses' },
] as const;
export type DateRange = (typeof DATE_RANGES)[number]['value'];

export interface EventFilters {
  /** Filtro rápido por familia de deportes (Resistencia, Equipo…). Se ignora si hay `sports`. */
  category: SportCategory | 'all';
  sports: SportSlug[];
  /** Estados explícitos del bottom sheet. Si está vacío se usan los de `cities`. */
  states: string[];
  /** Ciudad activa del header (slug de FEATURED_CITIES). Vacío = todo el país. */
  cities: string[];
  cost: CostFilter;
  distances: DistanceBucket[];
  dateRange: DateRange;
  query: string;
}

export const EMPTY_FILTERS: EventFilters = {
  category: 'all',
  sports: [],
  states: [],
  cities: [],
  cost: 'all',
  distances: [],
  dateRange: 'any',
  query: '',
};

/** Número de filtros activos (para el badge del botón de filtros). */
export function countActiveFilters(f: EventFilters): number {
  return (
    (f.sports.length ? 1 : 0) +
    (f.states.length ? 1 : 0) +
    (f.cost !== 'all' ? 1 : 0) +
    (f.distances.length ? 1 : 0) +
    (f.dateRange !== 'any' ? 1 : 0)
  );
}

const CARACAS_OFFSET_MS = -4 * 60 * 60 * 1000;

/** Fecha "de pared" en Caracas (los campos UTC del Date devuelto son la hora local VE). */
function caracasWall(now: Date): Date {
  return new Date(now.getTime() + CARACAS_OFFSET_MS);
}
/** Convierte medianoche "de pared" de Caracas (y, m, d) a instante ISO. */
function caracasMidnightIso(y: number, m: number, d: number): string {
  return new Date(Date.UTC(y, m, d) - CARACAS_OFFSET_MS).toISOString();
}

/** Rango [from, to) en ISO para el filtro de fecha, en hora de Venezuela. */
export function dateRangeBounds(range: DateRange, now: Date = new Date()): { from: string | null; to: string | null } {
  if (range === 'any') return { from: null, to: null };
  const w = caracasWall(now);
  const y = w.getUTCFullYear();
  const m = w.getUTCMonth();
  const d = w.getUTCDate();
  const dow = w.getUTCDay(); // 0 = domingo

  if (range === 'weekend') {
    // Viernes 00:00 → lunes 00:00. Si ya es fin de semana, desde hoy.
    const daysToFriday = dow === 0 ? -2 : dow === 6 ? -1 : 5 - dow;
    const daysToMonday = dow === 0 ? 1 : 8 - dow;
    return { from: caracasMidnightIso(y, m, d + Math.max(daysToFriday, 0)), to: caracasMidnightIso(y, m, d + daysToMonday) };
  }
  if (range === 'month') return { from: null, to: caracasMidnightIso(y, m + 1, 1) };
  return { from: null, to: caracasMidnightIso(y, m + 3, d + 1) };
}

type FilterArgs = Database['public']['Functions']['count_editions']['Args'];

/** Traduce los filtros de UI a argumentos de `search_editions` / `count_editions`. */
export function toRpcArgs(f: EventFilters, now: Date = new Date()): FilterArgs {
  const states = f.states.length ? f.states : statesForCities(f.cities);
  const { from, to } = dateRangeBounds(f.dateRange, now);
  const sports: string[] = f.sports.length ? f.sports : f.category !== 'all' ? sportSlugsInCategory(f.category) : [];
  return {
    p_sports: sports.length ? sports : null,
    p_states: states.length ? states : null,
    p_cost: f.cost,
    p_distances: f.distances.length ? f.distances : null,
    p_from: from,
    p_to: to,
    p_query: f.query.trim() || null,
  };
}
