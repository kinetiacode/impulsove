import type { NormalizedEvent, NormalizedRace, SportGuess } from './types.ts';

/** Venezuela: UTC-4 todo el año (sin horario de verano). */
export const CARACAS_OFFSET = '-04:00';

export function caracasToday(now: Date = new Date()): string {
  return new Date(now.getTime() - 4 * 3600_000).toISOString().slice(0, 10);
}

/** `2026-11-29` + `07:00` → `2026-11-29T07:00:00-04:00`. */
export function caracasIso(date: string, time: string | null): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`fecha inválida: ${date}`);
  const t = time && /^\d{1,2}:\d{2}$/.test(time) ? time.padStart(5, '0') : '00:00';
  return `${date}T${t}:00${CARACAS_OFFSET}`;
}

export function normalizeTime(time: string | null | undefined): string | null {
  if (!time) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return NAMED_ENTITIES[code] ?? whole;
  });
}

export function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

export function slugify(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** `10K`, `21,1 km`, `42.2K` → número de km. Devuelve null si no hay distancia. */
export function parseDistanceKm(text: string): number | null {
  const m = /(\d+(?:[.,]\d+)?)\s*(?:k|km|kms)\b/i.exec(text);
  if (!m) return null;
  const n = Number((m[1] ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 1000 ? n : null;
}

/** `$1.234,50` / `$35,00` / `35.00` → 35. */
export function parseUsd(text: string): number | null {
  const m = /(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/.exec(text.replace(/\$/g, ''));
  if (!m) return null;
  let raw = (m[1] ?? '').replace(/\s/g, '');
  if (/,\d{1,2}$/.test(raw)) raw = raw.replace(/\./g, '').replace(',', '.');
  else if (/\.\d{3}(\.|$)/.test(raw)) raw = raw.replace(/\./g, '');
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

const SPORT_RULES: [RegExp, SportGuess][] = [
  [/triat|duat|acuat/i, 'triatlon'],
  [/hyrox|funcional|crossfit|wod\b/i, 'hyrox'],
  [/trail|monta[nñ]a|ultra|vertical/i, 'trail'],
  [/cicl|bici|gran fondo|mtb|ruta en bici/i, 'ciclismo'],
  [/nado|nataci|aguas abiertas|swim/i, 'natacion'],
  [/marat|carrera|run\b|race\b|corre|caminata|\d+\s*k\b/i, 'running'],
];

export function guessSport(...texts: (string | null | undefined)[]): SportGuess {
  const present = texts.filter((t): t is string => !!t);
  // Prioridad por regla (no por orden de texto): un "trail" en el título gana a un "21K" en una modalidad.
  for (const [re, sport] of SPORT_RULES) if (present.some((t) => re.test(t))) return sport;
  // Sin pistas claras no se asume running: va a "otros" y el equipo lo ajusta al revisar.
  return 'otros';
}

/** Diccionario pequeño de sedes/ciudades. El primer match gana (lo específico va primero). */
const PLACES: [RegExp, string, string | null][] = [
  [/las mercedes|universidad metropolitana|unimet|chacao|altamira|parque del este|el hatillo|baruta|la urbina/i, 'Caracas', 'Miranda'],
  [/estadio universitario|ucv|los pr[oó]ceres|fuerte tiuna|parque central|el para[ií]so|la candelaria/i, 'Caracas', 'Distrito Capital'],
  [/higuerote/i, 'Higuerote', 'Miranda'],
  [/lecher[ií]a/i, 'Lechería', 'Anzoátegui'],
  [/puerto la cruz/i, 'Puerto La Cruz', 'Anzoátegui'],
  [/puerto cabello/i, 'Puerto Cabello', 'Carabobo'],
  [/puerto ordaz|ciudad guayana/i, 'Puerto Ordaz', 'Bolívar'],
  [/valencia/i, 'Valencia', 'Carabobo'],
  [/maracay/i, 'Maracay', 'Aragua'],
  [/maracaibo/i, 'Maracaibo', 'Zulia'],
  [/barquisimeto/i, 'Barquisimeto', 'Lara'],
  [/m[eé]rida/i, 'Mérida', 'Mérida'],
  [/margarita|porlamar|pampatar/i, 'Porlamar', 'Nueva Esparta'],
  [/la guaira|macuto|catia la mar/i, 'La Guaira', 'La Guaira'],
  [/caracas/i, 'Caracas', null],
];

export function guessLocation(...texts: (string | null | undefined)[]): { city: string | null; state: string | null } {
  for (const text of texts) {
    if (!text) continue;
    for (const [re, city, state] of PLACES) if (re.test(text)) return { city, state };
  }
  return { city: null, state: null };
}

export function minPrice(races: NormalizedRace[]): number | null {
  const prices = races.filter((r) => !r.is_free && r.price_usd != null).map((r) => r.price_usd as number);
  if (races.length && races.every((r) => r.is_free)) return 0;
  return prices.length ? Math.min(...prices) : null;
}

/** JSON con claves ordenadas → el hash no depende del orden de inserción. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * SHA-256 del contenido del evento. Excluye la identidad en la fuente (source, external_id,
 * source_url) para que el mismo evento publicado en dos URLs dé el mismo hash → 'duplicate'.
 */
export async function contentHash(event: NormalizedEvent): Promise<string> {
  const { source: _s, external_id: _e, source_url: _u, ...content } = event;
  const bytes = new TextEncoder().encode(stableStringify(content));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
