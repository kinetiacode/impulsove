import { formatEventDateTime, formatShortDate, priceSummary, racesLabel, type EditionCardRow } from '@impulsove/shared';
import { MapPin } from 'lucide-react';
import Link from 'next/link';
import { Card, CountdownLabel, FreeBadge, SportBadge, SportCover } from '@/components/ui';

const dayFmt = new Intl.DateTimeFormat('es-VE', { day: '2-digit', timeZone: 'America/Caracas' });
const monthFmt = new Intl.DateTimeFormat('es-VE', { month: 'short', timeZone: 'America/Caracas' });

/** Tarjeta de evento para la landing: enlaza a la ficha pública /e/[slug] (SEO interno). */
export function EventTile({ edition: e }: { edition: EditionCardRow }) {
  const price = priceSummary(e);
  const date = new Date(e.starts_at);
  const day = dayFmt.format(date);
  const month = monthFmt.format(date).replace('.', '').toUpperCase();
  return (
    <Link href={`/e/${e.slug}`} className="group block h-full rounded-[var(--radius-lg)] transition-transform duration-300 ease-[var(--ease-surface)] hover:-translate-y-1.5">
      <Card interactive className="flex h-full flex-col">
        {/* Barra con el color del deporte: identifica la disciplina de un vistazo. */}
        <span aria-hidden className="absolute inset-x-0 top-0 z-20 h-[3px]" style={{ backgroundColor: e.sport_color }} />
        <SportCover sportSlug={e.sport_slug} seed={e.slug} imageUrl={e.cover_image_url} className="h-36">
          <div className="relative h-full">
            <div className="flex flex-wrap gap-1.5 p-3">
              <SportBadge slug={e.sport_slug} appearance="glass" />
              <CountdownLabel startsAt={e.starts_at} fallback={formatShortDate(e.starts_at)} appearance="glass" />
            </div>
            {/* Fecha tipo dorsal de carrera. */}
            <div
              aria-hidden
              className="absolute right-3 bottom-3 flex min-w-12 flex-col items-center rounded-lg px-2 py-1 text-[#0D0F12] shadow-lg transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105"
              style={{ backgroundColor: e.sport_color }}
            >
              <span className="font-mono text-xl leading-none font-bold tabular">{day}</span>
              <span className="font-display text-[10px] font-extrabold tracking-widest">{month}</span>
            </div>
          </div>
        </SportCover>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <h3 className="line-clamp-2 min-h-[2.8rem] font-display text-lg leading-tight font-bold tracking-tight">{e.title}</h3>
          <p className="font-mono text-xs text-muted tabular">{formatEventDateTime(e.starts_at)}</p>
          {e.city ? (
            <p className="flex items-center gap-1 text-sm text-muted">
              <MapPin size={13} aria-hidden /> {e.city}
            </p>
          ) : null}
          <div className="mt-auto flex min-h-9 items-center justify-between gap-2 pt-2">
            <span className="min-w-0 truncate font-mono text-xs">{racesLabel(e.races)}</span>
            {e.is_free ? <FreeBadge /> : price ? <span className="shrink-0 font-mono text-sm font-bold whitespace-nowrap text-primary">{price}</span> : null}
          </div>
        </div>
      </Card>
    </Link>
  );
}
