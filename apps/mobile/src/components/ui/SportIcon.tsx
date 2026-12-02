import { getSport } from '@impulsove/shared';
import { Bike, Dumbbell, Footprints, Medal, Mountain, Trophy, Users, Waves, type LucideIcon } from 'lucide-react-native';

const ICONS: Record<string, LucideIcon> = {
  footprints: Footprints,
  trophy: Trophy,
  mountain: Mountain,
  dumbbell: Dumbbell,
  bike: Bike,
  medal: Medal,
  waves: Waves,
  users: Users,
};

export function sportIcon(slug: string | null | undefined): LucideIcon {
  return ICONS[getSport(slug).icon] ?? Footprints;
}

export function SportIcon({ slug, size = 18, color }: { slug: string; size?: number; color?: string }) {
  const Icon = sportIcon(slug);
  return <Icon size={size} color={color ?? getSport(slug).color} strokeWidth={2.25} />;
}
