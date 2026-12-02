/**
 * Formato común que todos los adaptadores producen. Se guarda tal cual en
 * `ingest_candidates.payload` (jsonb) y se hashea para deduplicar.
 * Solo datos fácticos: nada de descripciones largas, fotos descargadas ni datos de participantes.
 */
export interface NormalizedRace {
  label: string;
  distance_km: number | null;
  price_usd: number | null;
  is_free: boolean;
}

export type SportGuess = 'running' | 'trail' | 'hyrox' | 'ciclismo' | 'triatlon' | 'natacion' | 'otros';

export interface NormalizedEvent {
  /** Slug de `ingest_sources`. */
  source: string;
  /** Identificador estable dentro de la fuente (id o slug). */
  external_id: string;
  title: string;
  /** Sugerencia para el revisor; null si no hay pista clara. */
  sport_guess: SportGuess | null;
  /** ISO 8601 con offset de Caracas (-04:00). Si no hay hora se usa 00:00 y `time_local` = null. */
  starts_at: string;
  date_local: string;
  time_local: string | null;
  venue_name: string | null;
  city: string | null;
  state: string | null;
  races: NormalizedRace[];
  price_min_usd: number | null;
  /** Enlace oficial donde el usuario se inscribe (nunca intermediamos). */
  registration_url: string;
  /** URL de la ficha en la fuente; clave única del candidato. */
  source_url: string;
}

export interface CollectContext {
  /** Fecha de hoy en America/Caracas (YYYY-MM-DD). Los eventos anteriores se ignoran. */
  today: string;
}

export interface Fetcher {
  getText(url: string): Promise<string>;
}

export interface Adapter {
  slug: string;
  collect(fetcher: Fetcher, ctx: CollectContext): Promise<NormalizedEvent[]>;
}
