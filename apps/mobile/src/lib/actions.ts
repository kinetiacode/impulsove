import {
  buildRunClubShareMessage,
  buildWhatsAppShareMessage,
  googleCalendarUrl,
  googleMapsDirectionsUrl,
  instagramAppUrl,
  instagramUrl,
  registrationTarget,
  wazeUrl,
  type EditionCardRow,
  type RunClubCardRow,
} from '@impulsove/shared';
import * as Calendar from 'expo-calendar';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform, Share } from 'react-native';
import { data, type ClickInput } from '@/data';
import { appPlatform, env } from './env';

/** Registro de clic fire-and-forget: nunca bloquea ni rompe la UX. */
export function track(input: ClickInput): void {
  data.trackClick({ ...input, platform: appPlatform }).catch(() => undefined);
}

async function openExternal(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export { registrationTarget };

export function openRegistration(e: EditionCardRow): Promise<boolean> {
  const target = registrationTarget(e);
  if (!target) return Promise.resolve(false);
  track({ action: 'register_click', editionId: e.id, organizerId: e.organizer_id });
  return openExternal(target.url);
}

async function shareTextViaWhatsApp(text: string): Promise<boolean> {
  if (Platform.OS !== 'web') {
    const native = `whatsapp://send?text=${encodeURIComponent(text)}`;
    if (await Linking.canOpenURL(native).catch(() => false)) return openExternal(native);
  }
  // Sin WhatsApp instalado (o web): wa.me abre WhatsApp Web / la tienda.
  if (await openExternal(`https://wa.me/?text=${encodeURIComponent(text)}`)) return true;
  // Último recurso: hoja de compartir del sistema.
  await Share.share({ message: text }).catch(() => undefined);
  return true;
}

export function shareEditionWhatsApp(e: EditionCardRow): Promise<boolean> {
  track({ action: 'whatsapp_share', editionId: e.id, organizerId: e.organizer_id });
  return shareTextViaWhatsApp(buildWhatsAppShareMessage(e, env.webUrl));
}

export function shareRunClubWhatsApp(club: RunClubCardRow): Promise<boolean> {
  track({ action: 'whatsapp_share', sessionId: club.id, organizerId: club.organizer_id });
  return shareTextViaWhatsApp(buildRunClubShareMessage(club, env.webUrl));
}

export type MapApp = 'google' | 'waze';

export function openDirections(
  app: MapApp,
  place: { lat: number | null; lng: number | null; query: string },
  ids: Omit<ClickInput, 'action'>,
): Promise<boolean> {
  const url = app === 'waze' ? wazeUrl(place) : googleMapsDirectionsUrl(place);
  if (!url) return Promise.resolve(false);
  track({ action: 'map_open', ...ids });
  return openExternal(url);
}

export async function openInstagram(handle: string, ids: Omit<ClickInput, 'action'>): Promise<boolean> {
  const web = instagramUrl(handle);
  if (!web) return false;
  track({ action: 'instagram_click', ...ids });
  const app = instagramAppUrl(handle);
  if (Platform.OS !== 'web' && app && (await Linking.canOpenURL(app).catch(() => false))) return openExternal(app);
  return openExternal(web);
}

/** Abre una página propia (privacidad, publicar) dentro de la app, sin salir de ella. */
export async function openInAppBrowser(url: string): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
  } catch {
    await openExternal(url);
  }
}

// -----------------------------------------------------------------------------
// Calendario nativo
// -----------------------------------------------------------------------------

export type CalendarResult = 'saved' | 'denied' | 'unavailable' | 'error' | 'opened-web';

/** Elige dónde escribir: calendario por defecto en iOS; en Android el principal editable. */
async function pickWritableCalendar(): Promise<Calendar.ExpoCalendar | null> {
  if (Platform.OS === 'ios') return Calendar.getDefaultCalendarSync();
  const calendars = await Calendar.getCalendars();
  const writable = calendars.filter((c) => c.allowsModifications);
  return writable.find((c) => c.isPrimary) ?? writable[0] ?? null;
}

/**
 * "Guardar en mi calendario": pide permiso solo al tocar el botón y crea el evento con
 * recordatorios 48 h y 12 h antes. En web abre Google Calendar.
 */
export async function addEditionToCalendar(e: EditionCardRow): Promise<CalendarResult> {
  const location = [e.venue_name, e.city].filter(Boolean).join(', ');
  const details = `${e.title}\nMás info: ${env.webUrl}/e/${e.slug}\n\nAgendado con Impulso VE by Kinetia`;

  // Web y Expo Go: el calendario nativo (API nueva de SDK 58) no está disponible → Google Calendar.
  const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  if (Platform.OS === 'web' || inExpoGo) {
    track({ action: 'calendar_save', editionId: e.id, organizerId: e.organizer_id });
    await openExternal(googleCalendarUrl({ title: e.title, startsAt: e.starts_at, endsAt: e.ends_at, details, location }));
    return 'opened-web';
  }

  try {
    const permission = await Calendar.requestCalendarPermissions(true);
    if (!permission.granted) return 'denied';
    const calendar = await pickWritableCalendar();
    if (!calendar) return 'unavailable';

    const start = new Date(e.starts_at);
    const end = e.ends_at ? new Date(e.ends_at) : new Date(start.getTime() + 3 * 3_600_000);
    await calendar.createEvent({
      title: e.title,
      startDate: start,
      endDate: end,
      location,
      notes: details,
      timeZone: 'America/Caracas',
      alarms: [{ relativeOffset: -48 * 60 }, { relativeOffset: -12 * 60 }],
    });
    track({ action: 'calendar_save', editionId: e.id, organizerId: e.organizer_id });
    return 'saved';
  } catch {
    return 'error';
  }
}
