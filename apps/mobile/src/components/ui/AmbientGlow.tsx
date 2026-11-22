import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme';

export interface AmbientGlowProps {
  color?: string;
  /** Opacidad del centro del resplandor (0.10–0.15 según la guía de marca). */
  intensity?: number;
  /** Centro relativo al área del glow (0–1). */
  cx?: number;
  cy?: number;
  /** Radios relativos (0–1). El degradado llega a 0 antes del borde: nunca hay cortes duros. */
  rx?: number;
  ry?: number;
  /** Cuánto se desborda el glow fuera de su contenedor (px). */
  bleed?: number;
  style?: StyleProp<ViewStyle>;
}

/** Resplandor radial ambiental detrás de héroes y tarjetas destacadas. No intercepta toques. */
export function AmbientGlow({
  color,
  intensity = 0.14,
  cx = 0.5,
  cy = 0.3,
  rx = 0.5,
  ry = 0.5,
  bleed = 48,
  style,
}: AmbientGlowProps) {
  const theme = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const c = color ?? theme.colors.primary;
  const peak = intensity * (theme.isDark ? 1 : 0.7);
  return (
    <View pointerEvents="none" style={[styles.fill, { top: -bleed, left: -bleed, right: -bleed, bottom: -bleed }, style]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            cx={cx * 100}
            cy={cy * 100}
            fx={cx * 100}
            fy={cy * 100}
            rx={Math.min(rx, cx, 1 - cx) * 100}
            ry={Math.min(ry, cy, 1 - cy) * 100}
          >
            <Stop offset="0" stopColor={c} stopOpacity={peak} />
            <Stop offset="0.45" stopColor={c} stopOpacity={peak * 0.45} />
            <Stop offset="1" stopColor={c} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute' },
});
