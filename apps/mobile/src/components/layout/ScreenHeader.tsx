import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AmbientGlow, Text } from '@/components/ui';
import { useTheme } from '@/theme';

/** Cabecera editorial de pestaña: índice mono + título grande + acciones a la derecha. */
export function ScreenHeader({
  eyebrow,
  title,
  subtitle,
  right,
  glowColor,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  glowColor?: string;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + theme.spacing.md, paddingHorizontal: theme.spacing.page, gap: theme.spacing.md }}>
      <AmbientGlow color={glowColor} cy={0.1} intensity={0.12} />
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          {eyebrow ? (
            <Text variant="monoSm" color={glowColor ?? theme.colors.primary}>
              {eyebrow}
            </Text>
          ) : null}
          <Text variant="headlineLg" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="bodyMd" tone="muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  right: { flexDirection: 'row', gap: 8, alignItems: 'center' },
});
