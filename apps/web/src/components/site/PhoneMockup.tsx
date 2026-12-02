import { formatShortDate, hexToRgba, priceSummary, racesLabel, SPORT_LIST, type EditionCardRow } from '@impulsove/shared';
import { Bookmark, Compass, Map as MapIcon, Search, Settings, SlidersHorizontal, Users } from 'lucide-react';
import { PhoneFrame, SportBadge, SportCover, SportGlyph } from '@/components/ui';

/**
 * Mockup estilizado de la app con datos reales del calendario (no capturas falsas).
 * Decorativo: aria-hidden, la información está en el resto de la página.
 */
export function PhoneMockup({ editions }: { editions: EditionCardRow[] }) {
  const [first, second] = editions;
  return (
    <div aria-hidden className="relative select-none">
      <PhoneFrame>
        <div className="flex h-full flex-col bg-bg pt-10 text-[11px]">
          <div className="px-4">
            <p className="font-display text-[13px] font-extrabold">impulso<span className="text-primary">VE</span></p>
            <p className="font-display text-lg font-extrabold">Caracas ▾</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex h-8 flex-1 items-center gap-1.5 rounded-full border border-outline bg-surface px-3 text-muted">
                <Search size={12} /> Buscar eventos
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-outline bg-surface"><SlidersHorizontal size={12} /></div>
            </div>
            <div className="mt-2 flex gap-1.5 overflow-hidden">
              <span className="rounded-full bg-primary px-2.5 py-1 font-display font-bold text-on-primary">Todos</span>
              {SPORT_LIST.slice(0, 3).map((s) => (
                <span key={s.slug} className="flex items-center gap-1 rounded-full border border-outline px-2.5 py-1 font-display font-bold whitespace-nowrap">
                  <SportGlyph slug={s.slug} size={10} color={s.color} /> {s.name.split(' ')[0]}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-3 flex-1 space-y-2.5 overflow-hidden px-4">
            {[first, second].filter(Boolean).map((e, i) => (
              <div
                key={e!.id}
                className="overflow-hidden rounded-xl border border-hairline bg-surface"
                // El primer evento es el de la tarjeta flotante "Próxima salida": mismo color, para que se vea la conexión.
                style={i === 0 ? { borderColor: e!.sport_color, boxShadow: `0 0 0 1px ${e!.sport_color}, 0 0 26px ${hexToRgba(e!.sport_color, 0.4)}` } : undefined}
              >
                <SportCover sportSlug={e!.sport_slug} seed={e!.slug} className="h-16">
                  <div className="flex justify-between p-2">
                    <SportBadge slug={e!.sport_slug} appearance="glass" />
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/50"><Bookmark size={11} /></span>
                  </div>
                </SportCover>
                <div className="space-y-0.5 p-2.5">
                  <p className="line-clamp-1 font-display text-[12px] font-bold">{e!.title}</p>
                  <p className="font-mono text-[10px] text-muted">{formatShortDate(e!.starts_at)} · {e!.city}</p>
                  <div className="flex justify-between">
                    <span className="font-mono text-[10px]">{racesLabel(e!.races)}</span>
                    <span className={`font-mono text-[10px] font-bold ${e!.is_free ? 'text-secondary' : 'text-primary'}`}>{priceSummary(e!)}</span>
                  </div>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-xl border border-secondary/30 bg-surface p-2.5">
              <div>
                <p className="font-display text-[12px] font-bold">Pace 0 Run</p>
                <p className="font-mono text-[10px] text-muted">Jueves · 6:30 p.m. · Altamira</p>
              </div>
              <span className="rounded-md bg-secondary px-1.5 py-0.5 font-display text-[9px] font-bold text-on-secondary">GRATIS</span>
            </div>
          </div>
          <div className="grid grid-cols-5 border-t border-outline bg-bg/95 px-1 pt-2 pb-4 text-center font-display text-[8px] font-bold text-muted">
            {[
              [Compass, 'Explorar', true],
              [Users, 'Run Clubs', false],
              [MapIcon, 'Mapa', false],
              [Bookmark, 'Mis Eventos', false],
              [Settings, 'Ajustes', false],
            ].map(([Icon, label, active]) => {
              const I = Icon as typeof Compass;
              return (
                <span key={label as string} className={`flex flex-col items-center gap-1 ${active ? 'text-primary' : ''}`}>
                  <I size={14} />
                  {label as string}
                </span>
              );
            })}
          </div>
        </div>
      </PhoneFrame>
    </div>
  );
}
