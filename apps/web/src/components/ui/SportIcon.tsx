import { getSport } from '@impulsove/shared';
import { Bike, Dumbbell, Footprints, Medal, Mountain, Trophy, Users, Waves, type LucideProps } from 'lucide-react';

/**
 * Icono de deporte. Se resuelve con un switch (no con un componente dinámico) para que
 * React no recree el tipo de componente en cada render.
 */
export function SportGlyph({ slug, ...props }: LucideProps & { slug: string }) {
  const p = { strokeWidth: 2.25, 'aria-hidden': true, ...props };
  switch (getSport(slug).icon) {
    case 'mountain':
      return <Mountain {...p} />;
    case 'dumbbell':
      return <Dumbbell {...p} />;
    case 'bike':
      return <Bike {...p} />;
    case 'medal':
      return <Medal {...p} />;
    case 'waves':
      return <Waves {...p} />;
    case 'users':
      return <Users {...p} />;
    case 'trophy':
      return <Trophy {...p} />;
    default:
      return <Footprints {...p} />;
  }
}

/** Icono con el color del deporte por defecto. */
export function SportIcon({ slug, size = 18, color, className }: { slug: string; size?: number; color?: string; className?: string }) {
  return <SportGlyph slug={slug} size={size} color={color ?? getSport(slug).color} className={className} />;
}
