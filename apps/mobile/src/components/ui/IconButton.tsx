import type { LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface IconButtonProps {
  icon: LucideIcon;
  onPress: () => void;
  /** Obligatorio: los botones solo-icono necesitan nombre accesible. */
  accessibilityLabel: string;
  appearance?: 'glass' | 'surface' | 'plain' | 'primary';
  size?: number;
  active?: boolean;
  activeColor?: string;
  /** Contador sobre el botón (filtros activos). */
  badge?: number;
  /** Fondo e icono explícitos (p. ej. botón de WhatsApp). */
  background?: string;
  iconColor?: string;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon: Icon,
  onPress,
  accessibilityLabel,
  appearance = 'surface',
  size = 44,
  active,
  activeColor,
  badge,
  background,
  iconColor,
  style,
}: IconButtonProps) {
  const theme = useTheme();
  const c = theme.colors;
  const bg =
    appearance === 'glass'
      ? 'rgba(13,15,18,0.55)'
      : appearance === 'surface'
        ? c.surface
        : appearance === 'primary'
          ? c.primary
          : 'transparent';
  const fgBase = appearance === 'primary' ? c.onPrimary : active ? (activeColor ?? c.primary) : appearance === 'glass' ? '#F5F6F7' : c.onSurface;
  const fg = iconColor ?? fgBase;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={active != null ? { selected: active } : undefined}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background ?? bg,
          borderWidth: appearance === 'plain' ? 0 : 1,
          borderColor: background ?? (appearance === 'glass' ? 'rgba(255,255,255,0.12)' : c.hairline),
        },
        style,
      ]}
    >
      <Icon size={size * 0.45} color={fg} strokeWidth={2.25} fill={active && activeColor ? activeColor : 'none'} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: -2,
            right: -2,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
            paddingHorizontal: 4,
            backgroundColor: c.primary,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: c.background,
          }}
        >
          <Text variant="monoSm" color={c.onPrimary} style={{ fontSize: 10, lineHeight: 12 }}>
            {badge}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}
