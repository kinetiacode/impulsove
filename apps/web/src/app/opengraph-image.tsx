import { OG_SIZE, siteOgImage } from '@/lib/og';

export const alt = 'RutaVE by Kinetia — Todas las carreras y run clubs de Venezuela';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return siteOgImage();
}
