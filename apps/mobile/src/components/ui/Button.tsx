import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useStyles, useTheme, type Theme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'whatsapp' | 'surface';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  /** Icono al final (p. ej. ↗ para enlaces externos). */
  trailingIcon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

function palette(theme: Theme, variant: ButtonVariant) {
  const c = theme.colors;
  switch (variant) {
    case 'primary':
      return { bg: c.primary, fg: c.onPrimary, border: c.primary };
    case 'secondary':
      return { bg: c.secondary, fg: c.onSecondary, border: c.secondary };
    case 'whatsapp':
      return { bg: c.whatsapp, fg: c.onWhatsapp, border: c.whatsapp };
    case 'surface':
      return { bg: c.surfaceElevated, fg: c.onSurface, border: c.hairline };
    case 'outline':
      return { bg: 'transparent', fg: c.onSurface, border: c.outlineStrong };
    case 'ghost':
      return { bg: 'transparent', fg: c.primary, border: 'transparent' };
  }
}

function LoadingDots({ color }: { color: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }} accessibilityLabel="Cargando">
      {[0, 1, 2].map((i) => (
        <Dot key={i} color={color} delay={i * 140} />
      ))}
    </View>
  );
}

function Dot({ color, delay }: { color: string; delay: number }) {
  const o = useSharedValue(0.3);
  useEffect(() => {
    o.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0.3, { duration: 320 })), -1));
  }, [delay, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }, style]} />;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon: Icon,
  trailingIcon: Trailing,
  loading,
  disabled,
  fullWidth,
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const p = palette(theme, variant);
  const iconSize = size === 'lg' ? 20 : 18;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic={variant === 'primary' || variant === 'whatsapp' ? 'light' : 'selection'}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        { backgroundColor: p.bg, borderColor: p.border },
        fullWidth && styles.full,
        variant === 'primary' && styles.primaryShadow,
        style,
      ]}
    >
      {loading ? (
        <LoadingDots color={p.fg} />
      ) : (
        <>
          {Icon ? <Icon size={iconSize} color={p.fg} strokeWidth={2.25} /> : null}
          <Text variant={size === 'lg' ? 'labelLg' : 'labelMd'} color={p.fg} numberOfLines={1}>
            {label}
          </Text>
          {Trailing ? <Trailing size={iconSize - 2} color={p.fg} strokeWidth={2.25} /> : null}
        </>
      )}
    </PressableScale>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.spacing.sm,
      borderRadius: t.radii.full,
      borderWidth: StyleSheet.hairlineWidth * 2,
    },
    md: { height: 40, paddingHorizontal: t.spacing.lg },
    lg: { height: 54, paddingHorizontal: t.spacing.xl },
    full: { alignSelf: 'stretch' },
    primaryShadow: {
      shadowColor: t.colors.primary,
      shadowOpacity: t.isDark ? 0.35 : 0.25,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
  });
