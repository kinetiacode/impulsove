import { StyleSheet, View } from 'react-native';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from '@/theme';

export interface SectionHeaderProps {
  title: string;
  /** Índice editorial en mono ("01"), estilo estudio. */
  index?: string;
  /** Metadato a la derecha del título ("24 en Venezuela"). */
  meta?: string;
  action?: { label: string; onPress: () => void };
}

export function SectionHeader({ title, index, meta, action }: SectionHeaderProps) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        {index ? (
          <Text variant="monoSm" tone="primary">
            {index} —
          </Text>
        ) : null}
        <View style={styles.titleRow}>
          <Text variant="headlineSm" accessibilityRole="header">
            {title}
          </Text>
          {meta ? (
            <Text variant="monoSm" tone="muted">
              {meta}
            </Text>
          ) : null}
        </View>
      </View>
      {action ? (
        <PressableScale onPress={action.onPress} hitSlop={10} accessibilityRole="link">
          <Text variant="labelMd" color={theme.colors.primary}>
            {action.label}
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
});
