import { getSport } from '@rutave/shared';
import { createElement } from 'react';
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
  type LucideIcon,
} from 'lucide-react-native';

/** Nombre de icono (kebab-case, definido en `@rutave/shared`) → componente lucide. */
const ICONS: Record<string, LucideIcon> = {
  footprints: Footprints,
  mountain: Mountain,
  dumbbell: Dumbbell,
  bike: Bike,
  medal: Medal,
  waves: Waves,
  users: Users,
  goal: Goal,
  diamond: Diamond,
  'circle-dot': CircleDot,
  volleyball: Volleyball,
  shirt: Shirt,
  disc: Disc,
  target: Target,
  activity: Activity,
  'hand-fist': HandFist,
  swords: Swords,
  trophy: Trophy,
};

export function sportIcon(slug: string | null | undefined): LucideIcon {
  return ICONS[getSport(slug).icon] ?? Trophy;
}

export function SportIcon({ slug, size = 18, color }: { slug: string; size?: number; color?: string }) {
  // createElement: el tipo de componente se elige por deporte, no se crea en el render.
  return createElement(sportIcon(slug), { size, color: color ?? getSport(slug).color, strokeWidth: 2.25 });
}
