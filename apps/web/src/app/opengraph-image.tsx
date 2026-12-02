import { OG_SIZE, siteOgImage } from '@/lib/og';

export const alt = 'Impulso VE by Kinetia — Todos los eventos deportivos de Venezuela';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return siteOgImage();
}
