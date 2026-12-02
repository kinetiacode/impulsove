import { getSport, hexToRgba } from '@impulsove/shared';
import { Flame, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme';
import { Text } from './Text';

/** Convierte "#RRGGBB" en rgba con alfa (para fondos tintados del color de deporte). */
export const withAlpha = hexToRgba;

export interface BadgeProps {
  label: string;
  color: string;
  /** `tint`: texto de color sobre fondo tintado. `solid`: fondo de color con texto oscuro. */
  appearance?: 'tint' | 'solid' | 'glass';
  textColor?: string;
  icon?: LucideIcon;
  mono?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, color, appearance = 'tint', textColor, icon: Icon, mono, style }: BadgeProps) {
  const theme = useTheme();
  const fg = textColor ?? (appearance === 'solid' ? theme.colors.onPrimary : appearance === 'glass' ? '#F5F6F7' : color);
  const bg =
    appearance === 'solid' ? color : appearance === 'glass' ? 'rgba(13,15,18,0.62)' : withAlpha(color, theme.isDark ? 0.14 : 0.12);
  const border = appearance === 'glass' ? 'rgba(255,255,255,0.12)' : appearance === 'tint' ? withAlpha(color, 0.28) : color;
  return (
    <View style={[styles.base, { backgroundColor: bg, borderColor: border }, style]}>
      {Icon ? <Icon size={12} color={appearance === 'glass' ? color : fg} strokeWidth={2.5} /> : null}
      <Text variant={mono ? 'monoSm' : 'labelSm'} color={fg} uppercase={!mono}>
        {label}
      </Text>
    </View>
  );
}

export function SportBadge({ slug, appearance = 'tint' }: { slug: string; appearance?: BadgeProps['appearance'] }) {
  const s = getSport(slug);
  return <Badge label={s.badge} color={s.color} appearance={appearance} textColor={appearance === 'solid' ? s.onColor : undefined} />;
}

export function FreeBadge({ appearance = 'solid' }: { appearance?: BadgeProps['appearance'] }) {
  const theme = useTheme();
  return <Badge label="GRATIS" color={theme.colors.secondary} appearance={appearance} textColor={appearance === 'solid' ? theme.colors.onSecondary : undefined} />;
}

export function FeaturedBadge() {
  const theme = useTheme();
  return <Badge label="DESTACADO" color={theme.colors.tertiary} appearance="solid" textColor={theme.colors.onTertiary} icon={Flame} />;
}

/** "Faltan 8 días" en mono, con el primario como acento. */
export function CountdownBadge({ label, appearance = 'tint' }: { label: string; appearance?: BadgeProps['appearance'] }) {
  const theme = useTheme();
  const urgent = label === 'Hoy' || label === 'Mañana';
  return (
    <Badge
      label={label}
      mono
      color={urgent ? theme.colors.tertiary : theme.colors.primary}
      appearance={appearance}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
});
