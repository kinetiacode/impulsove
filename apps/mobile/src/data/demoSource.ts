import type { EditionCardRow, RunClubCardRow } from '@rutave/shared';
import demo from '@rutave/shared/demo';
import type { DataSource, FilterArgs } from './source';

/**
 * Fuente de datos de desarrollo: replica en memoria la lógica de `public.filter_editions`
 * sobre el seed exportado (`node scripts/export-demo-data.mjs`). Nunca se usa en producción.
 */
const editions = demo.editions as unknown as EditionCardRow[];
const clubs = demo.clubs as unknown as RunClubCardRow[];

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const OFFSET_MS = -4 * 3_600_000;

function caracasTodayStart(now = new Date()): number {
  const wall = new Date(now.getTime() + OFFSET_MS);
  return Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) - OFFSET_MS;
}

function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function matchesBucket(km: number, bucket: string): boolean {
  switch (bucket) {
    case '5k':
      return km <= 5;
    case '10k':
      return km > 5 && km <= 10;
    case '15-21k':
      return km > 10 && km <= 21.1;
    case '42k':
      return km > 21.1 && km <= 42.2;
    case 'ultra':
      return km > 42.2;
    default:
      return false;
  }
}

function filter(args: FilterArgs): EditionCardRow[] {
  const today = caracasTodayStart();
  const from = Math.max(args.p_from ? Date.parse(args.p_from) : today, today);
  const to = args.p_to ? Date.parse(args.p_to) : Infinity;
  const q = args.p_query?.trim() ? normalizeText(args.p_query.trim()) : null;
  return editions
    .filter((c) => {
      const t = Date.parse(c.starts_at);
      if (c.status !== 'published' || t < from || t >= to) return false;
      if (args.p_sports?.length && !args.p_sports.includes(c.sport_slug)) return false;
      if (args.p_states?.length && !(c.state && args.p_states.includes(c.state))) return false;
      if (args.p_cost === 'free' && !c.is_free) return false;
      if (args.p_cost === 'paid' && c.is_free) return false;
      if (args.p_distances?.length && !c.distances.some((km) => args.p_distances!.some((b) => matchesBucket(km, b)))) return false;
      if (args.p_featured_only && !c.is_featured) return false;
      if (q) {
        const hay = normalizeText([c.title, c.city, c.state, c.venue_name, c.organizer_name, c.sport_name, c.home_team, c.away_team, c.round_label].filter(Boolean).join(' '));
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at) || a.id.localeCompare(b.id));
}

export const demoSource: DataSource = {
  kind: 'demo',
  async searchEditions(args, limit, offset) {
    await wait();
    return filter(args).slice(offset, offset + limit);
  },
  async countEditions(args) {
    await wait(120);
    return filter(args).length;
  },
  async getEditionBySlug(slug) {
    await wait(150);
    return editions.find((e) => e.slug === slug) ?? null;
  },
  async getEditionsByIds(ids) {
    await wait(150);
    return editions.filter((e) => ids.includes(e.id));
  },
  async getRunClubs() {
    await wait();
    return clubs;
  },
  async trackClick(input) {
    if (__DEV__) console.log('[demo] click_event', input);
  },
  async submit(input) {
    await wait(400);
    if (__DEV__) console.log('[demo] submission', input);
  },
  async registerPushToken(input) {
    if (__DEV__) console.log('[demo] push_token', { ...input, token: '…' });
  },
};
