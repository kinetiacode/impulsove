import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme';

export interface SurfaceProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** `surface` (tarjetas), `elevated` (sheets, menús) o `lowest` (pozos, inputs). */
  level?: 'surface' | 'elevated' | 'lowest';
  radius?: number;
  /** Brillo interior superior (inner highlight) — desactivar en listas muy largas si hace falta. */
  highlight?: boolean;
  /** Borde de acento (tarjeta destacada / seleccionada). */
  accentBorder?: string;
}

/** Tarjeta base: borde 1px sutil + brillo interior superior + radio del sistema. */
export function Surface({ children, style, level = 'surface', radius, highlight = true, accentBorder }: SurfaceProps) {
  const theme = useTheme();
  const bg =
    level === 'elevated' ? theme.colors.surfaceElevated : level === 'lowest' ? theme.colors.surfaceLowest : theme.colors.surface;
  const r = radius ?? theme.radii.lg;
  return (
    <View
      style={[
        {
          backgroundColor: bg,
          borderRadius: r,
          borderWidth: 1,
          borderColor: accentBorder ?? theme.colors.hairline,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {highlight ? (
        <LinearGradient
          pointerEvents="none"
          colors={[theme.colors.highlight, 'transparent']}
          style={[StyleSheet.absoluteFill, { height: 48, borderTopLeftRadius: r, borderTopRightRadius: r }]}
        />
      ) : null}
      {children}
    </View>
  );
}
