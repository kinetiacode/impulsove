import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme';

export interface GlassProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  /** Dibuja la línea de borde inferior/superior (headers y tab bar). */
  edge?: 'top' | 'bottom' | 'none';
}

/**
 * Glassmorphism para headers flotantes y tab bar.
 * iOS: BlurView nativo. Android: en SDK 58 el blur real exige envolver toda la pantalla en
 * BlurTargetView y es costoso en gama baja, así que usamos un vidrio translúcido sólido
 * (mismo look, sin coste de GPU).
 */
export function Glass({ children, style, intensity = 60, edge = 'none' }: GlassProps) {
  const theme = useTheme();
  const edgeStyle =
    edge === 'none'
      ? null
      : { [edge === 'top' ? 'borderTopWidth' : 'borderBottomWidth']: StyleSheet.hairlineWidth, borderColor: theme.colors.outline };

  if (Platform.OS === 'ios') {
    return (
      <BlurView intensity={intensity} tint={theme.isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={[edgeStyle, style]}>
        {children}
      </BlurView>
    );
  }
  return (
    <View style={[{ backgroundColor: theme.isDark ? 'rgba(13,15,18,0.94)' : 'rgba(246,245,243,0.96)' }, edgeStyle, style]}>
      {children}
    </View>
  );
}
