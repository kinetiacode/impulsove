import 'server-only';
import { contourOpacity, contourPaths, formatLongDate, formatTime, getSport, hexToRgba, priceSummary, racesLabel, type EditionCardRow } from '@impulsove/shared';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };

const fontDir = join(process.cwd(), 'src', 'assets', 'fonts');
let fontsPromise: Promise<{ name: string; data: Buffer; weight: 800 | 500; style: 'normal' }[]> | null = null;

function fonts() {
  fontsPromise ??= Promise.all([
    readFile(join(fontDir, 'PlusJakartaSans_800ExtraBold.ttf')),
    readFile(join(fontDir, 'RedHatMono_500Medium.ttf')),
  ]).then(([jakarta, mono]) => [
    { name: 'Jakarta', data: jakarta, weight: 800 as const, style: 'normal' as const },
    { name: 'Mono', data: mono, weight: 500 as const, style: 'normal' as const },
  ]);
  return fontsPromise;
}

/** Fondo generativo (mismo arte que app/web) en SVG para Satori. */
function Art({ color, seed }: { color: string; seed: string }) {
  return (
    <svg width="1200" height="630" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0 }}>
      {contourPaths(seed, 11).map((d, i) => (
        <path key={i} d={d} stroke={color} strokeOpacity={contourOpacity(i) + 0.04} strokeWidth={0.25} fill="none" />
      ))}
    </svg>
  );
}

function Brand() {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
      <div style={{ display: 'flex', fontFamily: 'Jakarta', fontSize: 34, color: '#F5F6F7' }}>
        impulso<span style={{ color: '#FF5A1F', marginLeft: 8 }}>VE</span>
      </div>
      <div style={{ fontFamily: 'Mono', fontSize: 20, color: '#A3ABB6' }}>by Kinetia</div>
    </div>
  );
}

/** Tarjeta OG de una edición: lo que se ve al compartir /e/[slug] por WhatsApp. */
export async function editionOgImage(e: EditionCardRow | null) {
  if (!e) return siteOgImage();
  const sport = getSport(e.sport_slug);
  const price = priceSummary(e);
  const place = [e.venue_name, e.city].filter(Boolean).join(' · ');
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#0D0F12' }}>
        <div
          style={{
            position: 'absolute',
            top: 0, left: 0, width: '100%', height: '100%',
            display: 'flex',
            background: `linear-gradient(135deg, ${hexToRgba(sport.color, 0.5)} 0%, ${hexToRgba(sport.color, 0.1)} 50%, rgba(13,15,18,0) 100%)`,
          }}
        />
        <Art color={sport.color} seed={e.slug} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 64px', width: '100%', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Brand />
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ display: 'flex', fontFamily: 'Jakarta', fontSize: 22, letterSpacing: 2, color: sport.onColor, background: sport.color, padding: '8px 16px', borderRadius: 10 }}>
                {sport.badge}
              </div>
              {e.is_free ? (
                <div style={{ display: 'flex', fontFamily: 'Jakarta', fontSize: 22, color: '#0D0F12', background: '#C8F135', padding: '8px 16px', borderRadius: 10 }}>GRATIS</div>
              ) : null}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 30, color: '#FFD075' }}>
              {formatLongDate(e.starts_at).toUpperCase()} · {formatTime(e.starts_at)}
            </div>
            <div style={{ display: 'flex', fontFamily: 'Jakarta', fontSize: e.title.length > 34 ? 64 : 80, lineHeight: 1, letterSpacing: -2, color: '#F5F6F7', maxWidth: 1050 }}>
              {e.title}
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 28, color: '#A3ABB6', gap: 24 }}>
              {place ? <span>📍 {place}</span> : null}
            </div>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              {e.races.length ? (
                <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 30, color: '#F5F6F7', border: '2px solid rgba(255,255,255,0.15)', padding: '8px 18px', borderRadius: 12 }}>
                  {racesLabel(e.races)}
                </div>
              ) : null}
              {price && !e.is_free ? (
                <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 34, color: '#FF5A1F' }}>{price}</div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

/** Tarjeta OG genérica del sitio. */
export async function siteOgImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#0D0F12' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', background: 'radial-gradient(circle at 80% 10%, rgba(255,90,31,0.35), rgba(13,15,18,0) 60%)' }} />
        <Art color="#FF5A1F" seed="rutave-home" />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px', width: '100%', position: 'relative' }}>
          <Brand />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', fontFamily: 'Jakarta', fontSize: 84, lineHeight: 0.95, letterSpacing: -3, color: '#F5F6F7', maxWidth: 1000 }}>
              Todos los eventos deportivos de Venezuela en una sola app.
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 28, color: '#C8F135' }}>Running · Trail · Funcional · Ciclismo · Run clubs gratis</div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}
