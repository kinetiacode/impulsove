import { isSportSlug, VENEZUELA_STATES } from '@impulsove/shared';

/** Filas de modalidades que ofrece el editor (las existentes + libres). */
export const MAX_RACES = 8;

export interface ReviewRace {
  label: string;
  distance_km: number | null;
  price_usd: number | null;
  is_free: boolean;
}

export type ReviewEdit =
  | { ok: true; patch: Record<string, unknown> }
  | { ok: false; error: 'edit_title' | 'edit_sport' | 'edit_date' | 'edit_url' | 'edit_number' };

const text = (f: FormData, k: string, max = 160) => String(f.get(k) ?? '').trim().slice(0, max);

/** "12,5" → 12.5 · vacío → null · otra cosa → NaN (error). */
function num(raw: string): number | null {
  if (!raw) return null;
  const n = Number(raw.replace('$', '').replace(',', '.').trim());
  return Number.isFinite(n) && n >= 0 ? n : Number.NaN;
}

/** Convierte el formulario de revisión en los cambios del payload del candidato. */
export function parseReviewEdit(f: FormData): ReviewEdit {
  const title = text(f, 'title', 140);
  if (title.length < 3) return { ok: false, error: 'edit_title' };

  const sport = text(f, 'sport');
  if (!isSportSlug(sport)) return { ok: false, error: 'edit_sport' };

  const date = text(f, 'date');
  const time = text(f, 'time') || '07:00';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { ok: false, error: 'edit_date' };

  const url = text(f, 'registration_url', 500);
  if (url && !/^https?:\/\/\S+$/i.test(url)) return { ok: false, error: 'edit_url' };

  const state = text(f, 'state');
  const races: ReviewRace[] = [];
  for (let i = 0; i < MAX_RACES; i++) {
    const label = text(f, `race_label_${i}`, 80);
    if (!label) continue;
    const km = num(text(f, `race_km_${i}`));
    const priceRaw = text(f, `race_price_${i}`);
    const isFree = /^(gratis|free|0)$/i.test(priceRaw);
    const price = isFree ? null : num(priceRaw);
    if (Number.isNaN(km) || Number.isNaN(price)) return { ok: false, error: 'edit_number' };
    races.push({ label, distance_km: km, price_usd: price, is_free: isFree });
  }

  return {
    ok: true,
    patch: {
      title,
      sport_guess: sport,
      starts_at: `${date}T${time}:00-04:00`,
      time_assumed: false,
      venue_name: text(f, 'venue_name') || null,
      city: text(f, 'city', 80) || null,
      state: (VENEZUELA_STATES as readonly string[]).includes(state) ? state : null,
      registration_url: url || null,
      races,
    },
  };
}
