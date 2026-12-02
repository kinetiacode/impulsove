import { getEditionBySlug } from '@/lib/data';
import { editionOgImage, OG_SIZE } from '@/lib/og';

export const alt = 'Ficha del evento en Impulso VE';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const edition = await getEditionBySlug(slug).catch(() => null);
  return editionOgImage(edition);
}
