/**
 * Formateadores deterministas en hora de Venezuela (America/Caracas = UTC-4 fijo, sin DST).
 * No dependen de `Intl` para comportarse igual en Hermes (Android gama baja), Node y navegador.
 */
import type { RaceJson } from './database.types';

export const VE_UTC_OFFSET_HOURS = -4;
const OFFSET_MS = VE_UTC_OFFSET_HOURS * 3_600_000;
const DAY_MS = 86_400_000;

export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;
export const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;
export const WEEKDAYS_PLURAL = ['Domingos', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábados'] as const;
export const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
] as const;
export const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'] as const;

interface WallParts {
  year: number;
  month: number; // 0-11
  day: number;
  weekday: number; // 0 = domingo
  hours: number;
  minutes: number;
}

function toDate(input: string | Date): Date {
  return input instanceof Date ? input : new Date(input);
}

/** Descompone un instante en su fecha/hora "de pared" en Venezuela. */
export function caracasParts(input: string | Date): WallParts {
  const w = new Date(toDate(input).getTime() + OFFSET_MS);
  return {
    year: w.getUTCFullYear(),
    month: w.getUTCMonth(),
    day: w.getUTCDate(),
    weekday: w.getUTCDay(),
    hours: w.getUTCHours(),
    minutes: w.getUTCMinutes(),
  };
}

/** Hoy en Venezuela como YYYY-MM-DD (para validar fechas y limitar el selector de fecha). */
export function caracasToday(now: Date = new Date()): string {
  const p = caracasParts(now);
  return `${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Número de día "calendario" en Venezuela (para diferencias en días naturales). */
function caracasDayNumber(input: string | Date): number {
  return Math.floor((toDate(input).getTime() + OFFSET_MS) / DAY_MS);
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "6:00 a.m." / "6:30 p.m." */
export function formatClock(hours: number, minutes: number): string {
  const suffix = hours < 12 ? 'a.m.' : 'p.m.';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${pad2(minutes)} ${suffix}`;
}

/** Hora de un instante: "6:00 a.m." */
export function formatTime(input: string | Date): string {
  const p = caracasParts(input);
  return formatClock(p.hours, p.minutes);
}

/** Hora de una columna `time` de Postgres ("18:30:00") → "6:30 p.m." */
export function formatTimeOfDay(time: string): string {
  const [h = '0', m = '0'] = time.split(':');
  return formatClock(Number(h), Number(m));
}

/** "Dom 29 Nov" */
export function formatShortDate(input: string | Date): string {
  const p = caracasParts(input);
  return `${WEEKDAYS_SHORT[p.weekday]} ${p.day} ${MONTHS_SHORT[p.month]}`;
}

/** "Dom 29 Nov · 6:00 a.m." */
export function formatEventDateTime(input: string | Date): string {
  return `${formatShortDate(input)} · ${formatTime(input)}`;
}

/** "Domingo 29 de noviembre, 2026" */
export function formatLongDate(input: string | Date): string {
  const p = caracasParts(input);
  return `${WEEKDAYS[p.weekday]} ${p.day} de ${MONTHS[p.month]}, ${p.year}`;
}

/** "Domingo 29 de noviembre, 2026 · 6:00 a.m." */
export function formatLongDateTime(input: string | Date): string {
  return `${formatLongDate(input)} · ${formatTime(input)}`;
}

/** Bloque calendario para tarjetas compactas: { month: 'NOV', day: '29' } */
export function formatDateBlock(input: string | Date): { month: string; day: string; weekday: string } {
  const p = caracasParts(input);
  return {
    month: (MONTHS_SHORT[p.month] ?? '').toUpperCase(),
    day: pad2(p.day),
    weekday: (WEEKDAYS_SHORT[p.weekday] ?? '').toUpperCase(),
  };
}

/** "Domingo 29 de noviembre" capitalizado para titulares, sin año. */
export function formatDayHeading(input: string | Date): string {
  const p = caracasParts(input);
  return capitalize(`${WEEKDAYS[p.weekday]} ${p.day} de ${MONTHS[p.month]}`);
}

// -----------------------------------------------------------------------------
// Cuenta regresiva
// -----------------------------------------------------------------------------

export interface Countdown {
  /** Días naturales en Venezuela hasta el evento (0 = hoy). Negativo si ya pasó. */
  calendarDays: number;
  /** Componentes exactos hasta el inicio (para el contador vivo DD:HH:MM:SS). */
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  isToday: boolean;
  /** Texto corto para badges: "Faltan 8 días", "Mañana", "Hoy", "Finalizado". */
  label: string;
}

export function getCountdown(startsAt: string | Date, now: Date = new Date()): Countdown {
  const start = toDate(startsAt);
  const diff = start.getTime() - now.getTime();
  const calendarDays = caracasDayNumber(start) - caracasDayNumber(now);
  const isToday = calendarDays === 0;
  // "Finalizado" solo cuando ya pasó el día del evento (el mismo día se mantiene "Hoy").
  const isPast = calendarDays < 0;
  const total = Math.max(diff, 0);
  const days = Math.floor(total / DAY_MS);
  const hours = Math.floor((total % DAY_MS) / 3_600_000);
  const minutes = Math.floor((total % 3_600_000) / 60_000);
  const seconds = Math.floor((total % 60_000) / 1000);

  let label: string;
  if (isPast) label = 'Finalizado';
  else if (isToday) label = 'Hoy';
  else if (calendarDays === 1) label = 'Mañana';
  else label = `Faltan ${calendarDays} días`;

  return { calendarDays, days, hours, minutes, seconds, isPast, isToday, label };
}

/** Próxima ocurrencia (instante) de una sesión semanal en hora de Venezuela. */
export function nextWeeklyOccurrence(dayOfWeek: number, time: string, now: Date = new Date()): Date {
  const [h = '0', m = '0'] = time.split(':');
  const p = caracasParts(now);
  let delta = (dayOfWeek - p.weekday + 7) % 7;
  const candidate = () =>
    new Date(Date.UTC(p.year, p.month, p.day + delta, Number(h), Number(m)) - OFFSET_MS);
  if (delta === 0 && candidate().getTime() <= now.getTime()) delta = 7;
  return candidate();
}

/** "Hoy · 6:30 p.m." / "Mañana · 6:00 a.m." / "Jueves · 6:30 p.m." */
export function formatNextSession(dayOfWeek: number, time: string, now: Date = new Date()): string {
  const next = nextWeeklyOccurrence(dayOfWeek, time, now);
  const days = caracasDayNumber(next) - caracasDayNumber(now);
  const when = days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : WEEKDAYS[dayOfWeek];
  return `${when} · ${formatTimeOfDay(time)}`;
}

/** "Todos los jueves · 6:30 p.m." */
export function formatWeeklySchedule(dayOfWeek: number, time: string): string {
  const day = WEEKDAYS_PLURAL[dayOfWeek] ?? '';
  return `${dayOfWeek === 0 || dayOfWeek === 6 ? day : `Todos los ${day.toLowerCase()}`} · ${formatTimeOfDay(time)}`;
}

/** "Verificado hoy" / "Verificado hace 2 días" / "Verificado el 3 Oct" */
export function formatVerified(input: string | Date, now: Date = new Date()): string {
  const days = caracasDayNumber(now) - caracasDayNumber(input);
  if (days <= 0) return 'Verificado hoy';
  if (days === 1) return 'Verificado ayer';
  if (days < 30) return `Verificado hace ${days} días`;
  const p = caracasParts(input);
  return `Verificado el ${p.day} ${MONTHS_SHORT[p.month]}`;
}

// -----------------------------------------------------------------------------
// Distancias y precios
// -----------------------------------------------------------------------------

/** Separador de miles "." y decimal "," (convención venezolana). */
export function formatNumberVE(value: number, decimals = 0): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int = '0', dec] = fixed.split('.');
  const withThousands = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${value < 0 ? '-' : ''}${withThousands}${dec ? `,${dec}` : ''}`;
}

/** "$35" / "$25,50" */
export function formatUsd(value: number): string {
  return `$${formatNumberVE(value, Number.isInteger(value) ? 0 : 2)}`;
}

/** Referencia en bolívares a una tasa dada: "≈ Bs. 1.234,56". */
export function formatBsReference(usd: number, ratePerUsd: number): string {
  return `≈ Bs. ${formatNumberVE(usd * ratePerUsd, 2)}`;
}

/** "21,1 km" / "10 km" */
export function formatDistanceKm(km: number): string {
  return `${formatNumberVE(km, Number.isInteger(km) ? 0 : 1)} km`;
}

export function racePriceLabel(race: Pick<RaceJson, 'is_free' | 'price_usd'>): string {
  if (race.is_free || !race.price_usd) return 'GRATIS';
  return formatUsd(race.price_usd);
}

/** "Desde $35" / "$25" / "GRATIS" / null si no hay precio publicado. */
export function priceSummary(input: { is_free: boolean; min_price_usd: number | null; races?: RaceJson[] }): string | null {
  if (input.is_free) return 'GRATIS';
  if (input.min_price_usd == null) return null;
  const paid = (input.races ?? []).filter((r) => !r.is_free && r.price_usd);
  const distinct = new Set(paid.map((r) => r.price_usd));
  return distinct.size > 1 ? `Desde ${formatUsd(input.min_price_usd)}` : formatUsd(input.min_price_usd);
}

/** "5K · 10K · 21K" */
export function racesLabel(races: Pick<RaceJson, 'label'>[], separator = ' · '): string {
  return races.map((r) => r.label).join(separator);
}
