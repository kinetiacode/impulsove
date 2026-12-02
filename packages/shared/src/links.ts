/** Deep links externos (Maps, Waze, Instagram, WhatsApp) y URLs públicas de Impulso VE. */

export const KINETIA_URL = 'https://kinetiacode.com';

/**
 * Dominio web por defecto; cada app lo sobreescribe con su variable de entorno
 * (NEXT_PUBLIC_SITE_URL / EXPO_PUBLIC_WEB_URL). Cambiar al dominio propio cuando se registre.
 */
export const DEFAULT_WEB_URL = 'https://impulsove.joseangelrabel99.workers.dev';

export function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

export function publicEditionUrl(baseUrl: string, slug: string): string {
  return `${normalizeBaseUrl(baseUrl)}/e/${encodeURIComponent(slug)}`;
}

interface Place {
  lat?: number | null;
  lng?: number | null;
  /** Texto de búsqueda alternativo si no hay coordenadas. */
  query?: string | null;
  googleMapsUrl?: string | null;
}

export function googleMapsUrl(place: Place): string | null {
  if (place.googleMapsUrl) return place.googleMapsUrl;
  if (place.lat != null && place.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;
  }
  if (place.query) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.query)}`;
  return null;
}

/** Mapa incrustable (iframe) sin clave de API: vista previa del punto de salida en la ficha. */
export function googleMapsEmbedUrl(place: Place): string | null {
  if (place.lat != null && place.lng != null) {
    return `https://www.google.com/maps?q=${place.lat},${place.lng}&z=15&output=embed`;
  }
  if (place.query) return `https://www.google.com/maps?q=${encodeURIComponent(place.query)}&z=15&output=embed`;
  return null;
}

export function googleMapsDirectionsUrl(place: Place): string | null {
  if (place.lat != null && place.lng != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  }
  if (place.query) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place.query)}`;
  return null;
}

export function wazeUrl(place: Place): string | null {
  if (place.lat != null && place.lng != null) return `https://waze.com/ul?ll=${place.lat},${place.lng}&navigate=yes`;
  if (place.query) return `https://waze.com/ul?q=${encodeURIComponent(place.query)}&navigate=yes`;
  return null;
}

export function normalizeInstagramHandle(handle: string): string {
  return handle.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '');
}

export function instagramUrl(handle: string | null | undefined): string | null {
  if (!handle) return null;
  const clean = normalizeInstagramHandle(handle);
  return clean ? `https://www.instagram.com/${clean}/` : null;
}

/** Deep link a la app de Instagram (fallback a la web si no está instalada). */
export function instagramAppUrl(handle: string | null | undefined): string | null {
  if (!handle) return null;
  const clean = normalizeInstagramHandle(handle);
  return clean ? `instagram://user?username=${clean}` : null;
}

/** Compartir texto por WhatsApp (sin destinatario). */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Chat directo con un número (formato internacional, solo dígitos). */
export function whatsappChatUrl(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** "Añadir a Google Calendar" para la web pública (la app usa expo-calendar nativo). */
export function googleCalendarUrl(input: {
  title: string;
  startsAt: string;
  endsAt?: string | null;
  details?: string;
  location?: string;
}): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const start = new Date(input.startsAt);
  const end = input.endsAt ? new Date(input.endsAt) : new Date(start.getTime() + 3 * 3_600_000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    ctz: 'America/Caracas',
  });
  if (input.details) params.set('details', input.details);
  if (input.location) params.set('location', input.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * A dónde lleva "Inscribirme / Más info": enlace oficial → web del organizador → Instagram.
 * Nunca procesamos inscripciones: siempre es un sitio externo del organizador.
 */
export function registrationTarget(e: {
  registration_url: string | null;
  organizer_website: string | null;
  organizer_instagram: string | null;
}): { url: string; label: string } | null {
  if (e.registration_url) return { url: e.registration_url, label: 'Inscribirme / Más info' };
  if (e.organizer_website) return { url: e.organizer_website, label: 'Más info del organizador' };
  const ig = instagramUrl(e.organizer_instagram);
  if (ig) return { url: ig, label: 'Más info en Instagram' };
  return null;
}
