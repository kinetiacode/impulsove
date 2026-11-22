import { formatEventDateTime, formatShortDate, priceSummary, racesLabel, type EditionCardRow } from '@rutave/shared';
import { MapPin } from 'lucide-react';
import Link from 'next/link';
import { Card, CountdownLabel, FreeBadge, SportBadge, SportCover } from '@/components/ui';

/** Tarjeta de evento para la landing: enlaza a la ficha pública /e/[slug] (SEO interno). */
export function EventTile({ edition: e }: { edition: EditionCardRow }) {
  const price = priceSummary(e);
  return (
    <Link href={`/e/${e.slug}`} className="group block rounded-[var(--radius-lg)]">
      <Card interactive className="h-full">
        <SportCover sportSlug={e.sport_slug} seed={e.slug} imageUrl={e.cover_image_url} className="h-36">
          <div className="flex flex-wrap gap-1.5 p-3">
            <SportBadge slug={e.sport_slug} appearance="glass" />
            <CountdownLabel startsAt={e.starts_at} fallback={formatShortDate(e.starts_at)} appearance="glass" />
          </div>
        </SportCover>
        <div className="space-y-1.5 p-4">
          <h3 className="line-clamp-2 font-display text-lg leading-tight font-bold tracking-tight group-hover:text-primary">{e.title}</h3>
          <p className="font-mono text-xs text-muted tabular">{formatEventDateTime(e.starts_at)}</p>
          {e.city ? (
            <p className="flex items-center gap-1 text-sm text-muted">
              <MapPin size={13} aria-hidden /> {e.city}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="truncate font-mono text-xs">{racesLabel(e.races)}</span>
            {e.is_free ? <FreeBadge /> : price ? <span className="font-mono text-sm font-bold text-primary">{price}</span> : null}
          </div>
        </div>
      </Card>
    </Link>
  );
}
