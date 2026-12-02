/** Motor viral: mensajes de WhatsApp limpios para ediciones y run clubs. */
import type { EditionCardRow, RunClubCardRow } from './database.types';
import { formatShortDate, formatTime, formatWeeklySchedule, priceSummary, racesLabel } from './format';
import { publicEditionUrl } from './links';
import { getSport } from './sports';

const SPORT_EMOJI: Record<string, string> = {
  running: '🏃',
  trail: '⛰️',
  hyrox: '🏋️',
  ciclismo: '🚴',
  triatlon: '🏊',
  natacion: '🌊',
  'run-clubs': '👟',
  otros: '🏅',
};

type ShareableEdition = Pick<
  EditionCardRow,
  'title' | 'slug' | 'starts_at' | 'venue_name' | 'city' | 'races' | 'is_free' | 'min_price_usd' | 'sport_slug'
>;

/**
 * 🏃 *La Media Hipereventos 21K* (5K · 10K · 21K)
 * 📅 Dom 29 Nov · 6:00 a.m.
 * 📍 Av. Río de Janeiro, Las Mercedes, Caracas
 * 💰 Desde $25
 *
 * Ver detalles e inscripción aquí:
 * https://rutave.app/e/la-media-hipereventos-2026
 */
export function buildWhatsAppShareMessage(edition: ShareableEdition, webBaseUrl: string): string {
  const emoji = SPORT_EMOJI[getSport(edition.sport_slug).slug] ?? '🏃';
  const distances = edition.races.length ? ` (${racesLabel(edition.races)})` : '';
  const place = [edition.venue_name, edition.city].filter(Boolean).join(', ');
  const price = priceSummary(edition);

  const lines = [
    `${emoji} *${edition.title}*${distances}`,
    `📅 ${formatShortDate(edition.starts_at)} · ${formatTime(edition.starts_at)}`,
    place ? `📍 ${place}` : null,
    price ? `💰 ${price}` : null,
    '',
    'Ver detalles e inscripción aquí:',
    publicEditionUrl(webBaseUrl, edition.slug),
  ];
  return lines.filter((l): l is string => l !== null).join('\n');
}

type ShareableClub = Pick<RunClubCardRow, 'title' | 'day_of_week' | 'start_time' | 'meeting_point' | 'city' | 'distance_label' | 'pace_info'>;

export function buildRunClubShareMessage(club: ShareableClub, appUrl: string): string {
  const details = [club.distance_label, club.pace_info].filter(Boolean).join(' · ');
  return [
    `👟 *${club.title}* — Run Club gratis`,
    `🗓️ ${formatWeeklySchedule(club.day_of_week, club.start_time)}`,
    `📍 ${club.meeting_point}, ${club.city}`,
    details ? `⚡ ${details}` : null,
    '',
    'Encuentra más eventos deportivos y run clubs en Impulso VE:',
    appUrl,
  ]
    .filter((l): l is string => l !== null)
    .join('\n');
}

export function buildAppShareMessage(appUrl: string): string {
  return [
    '🏁 Todos los eventos deportivos de Venezuela en una sola app: *Impulso VE*.',
    'Filtra por ciudad y deporte, guarda tus eventos y recibe alertas.',
    '',
    appUrl,
  ].join('\n');
}
