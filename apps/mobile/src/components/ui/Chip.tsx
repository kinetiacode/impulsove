import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useStyles, useTheme, type Theme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: LucideIcon;
  /** Color de acento al seleccionar (color de deporte). Por defecto el primario. */
  accent?: string;
  /** Texto sobre el acento seleccionado. */
  onAccent?: string;
  /** Contador opcional (p. ej. resultados por deporte). */
  count?: number;
  size?: 'sm' | 'md';
}

/** Chip seleccionable con transición de color animada y háptico de selección. */
export function Chip({ label, selected = false, onPress, icon: Icon, accent, onAccent, count, size = 'md' }: ChipProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const accentColor = accent ?? theme.colors.primary;
  const fg = selected ? (onAccent ?? theme.colors.onPrimary) : theme.colors.onSurface;
  const progress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(selected ? 1 : 0, { duration: theme.motion.stateChange.duration * 1.6 });
  }, [selected, progress, theme.motion.stateChange.duration]);

  const animated = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [theme.colors.surface, accentColor]),
    borderColor: interpolateColor(progress.value, [0, 1], [theme.colors.outline, accentColor]),
  }));

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={count != null ? `${label}, ${count}` : label}
    >
      <Animated.View style={[styles.base, size === 'sm' ? styles.sm : styles.md, animated]}>
        {Icon ? <Icon size={size === 'sm' ? 14 : 16} color={selected ? fg : accentColor} strokeWidth={2.25} /> : null}
        <Text variant={size === 'sm' ? 'labelMd' : 'labelLg'} color={fg}>
          {label}
        </Text>
        {count != null ? (
          <Text variant="monoSm" color={selected ? fg : theme.colors.onSurfaceMuted}>
            {count}
          </Text>
        ) : null}
      </Animated.View>
    </PressableScale>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: t.radii.full,
      borderWidth: 1,
    },
    sm: { height: 32, paddingHorizontal: t.spacing.md },
    md: { height: 40, paddingHorizontal: t.spacing.lg },
  });
