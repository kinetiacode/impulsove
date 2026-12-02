import { getSport } from '@rutave/shared';
import {
  Activity,
  Bike,
  CircleDot,
  Diamond,
  Disc,
  Dumbbell,
  Footprints,
  Goal,
  HandFist,
  Medal,
  Mountain,
  Shirt,
  Swords,
  Target,
  Trophy,
  Users,
  Volleyball,
  Waves,
  type LucideProps,
} from 'lucide-react';

/**
 * Icono de deporte. Se resuelve con un switch (no con un componente dinámico) para que
 * React no recree el tipo de componente en cada render. Los nombres vienen de `@rutave/shared`.
 */
export function SportGlyph({ slug, ...props }: LucideProps & { slug: string }) {
  const p = { strokeWidth: 2.25, 'aria-hidden': true, ...props };
  switch (getSport(slug).icon) {
    case 'footprints':
      return <Footprints {...p} />;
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
    case 'goal':
      return <Goal {...p} />;
    case 'diamond':
      return <Diamond {...p} />;
    case 'circle-dot':
      return <CircleDot {...p} />;
    case 'volleyball':
      return <Volleyball {...p} />;
    case 'shirt':
      return <Shirt {...p} />;
    case 'disc':
      return <Disc {...p} />;
    case 'target':
      return <Target {...p} />;
    case 'activity':
      return <Activity {...p} />;
    case 'hand-fist':
      return <HandFist {...p} />;
    case 'swords':
      return <Swords {...p} />;
    default:
      return <Trophy {...p} />;
  }
}

/** Icono con el color del deporte por defecto. */
export function SportIcon({ slug, size = 18, color, className }: { slug: string; size?: number; color?: string; className?: string }) {
  return <SportGlyph slug={slug} size={size} color={color ?? getSport(slug).color} className={className} />;
}
