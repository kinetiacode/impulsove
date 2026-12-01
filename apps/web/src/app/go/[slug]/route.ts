import {
  buildWhatsAppShareMessage,
  googleCalendarUrl,
  googleMapsDirectionsUrl,
  instagramUrl,
  registrationTarget,
  whatsappShareUrl,
  type ClickAction,
} from '@impulsove/shared';
import { getEditionBySlug } from '@/lib/data';
import { siteUrl } from '@/lib/env';
import { supabase } from '@/lib/supabase';

/**
 * Salidas trackeadas desde la ficha pública: registra el clic (analítica B2B) y redirige
 * al destino oficial. Funciona sin JavaScript (enlaces normales) y nunca bloquea al usuario:
 * si el registro falla o tarda, redirige igual.
 *   /go/[slug]?a=register | whatsapp | calendar | maps | instagram
 */
const ACTIONS: Record<string, ClickAction> = {
  register: 'register_click',
  whatsapp: 'whatsapp_share',
  calendar: 'calendar_save',
  maps: 'map_open',
  instagram: 'instagram_click',
};

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kind = new URL(request.url).searchParams.get('a') ?? 'register';
  const action = ACTIONS[kind];
  const edition = await getEditionBySlug(slug);
  const fallback = new URL(`/e/${encodeURIComponent(slug)}`, siteUrl());

  if (!edition || !action) return Response.redirect(fallback, 302);

  const place = [edition.venue_name, edition.city].filter(Boolean).join(', ');
  const target = (() => {
    switch (kind) {
      case 'whatsapp':
        return whatsappShareUrl(buildWhatsAppShareMessage(edition, siteUrl()));
      case 'calendar':
        return googleCalendarUrl({
          title: edition.title,
          startsAt: edition.starts_at,
          endsAt: edition.ends_at,
          location: place,
          details: `Más info: ${siteUrl()}/e/${edition.slug}`,
        });
      case 'maps':
        return googleMapsDirectionsUrl({ lat: edition.lat, lng: edition.lng, query: `${place}, Venezuela` });
      case 'instagram':
        return instagramUrl(edition.organizer_instagram);
      default:
        return registrationTarget(edition)?.url ?? null;
    }
  })();
  if (!target) return Response.redirect(fallback, 302);

  const db = supabase();
  if (db) {
    // Máximo 1,5 s esperando el insert: la redirección es lo prioritario.
    await Promise.race([
      db.from('click_events').insert({ action, edition_id: edition.id, organizer_id: edition.organizer_id, platform: 'web' }),
      new Promise((r) => setTimeout(r, 1500)),
    ]).catch(() => undefined);
  }

  return new Response(null, {
    status: 302,
    headers: { Location: target, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  });
}
