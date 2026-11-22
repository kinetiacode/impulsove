import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AmbientGlow } from './AmbientGlow';
import { Button } from './Button';
import { Text } from './Text';
import { useTheme } from '@/theme';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Siempre con salida: ningún estado vacío es un callejón sin salida. */
  action?: { label: string; onPress: () => void; icon?: LucideIcon };
  accent?: string;
}

export function EmptyState({ icon: Icon, title, body, action, accent }: EmptyStateProps) {
  const theme = useTheme();
  const color = accent ?? theme.colors.primary;
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}>
        <AmbientGlow color={color} intensity={0.22} cx={0.5} cy={0.5} rx={0.5} ry={0.5} />
        <View style={[styles.iconCircle, { borderColor: theme.colors.hairline, backgroundColor: theme.colors.surface }]}>
          <Icon size={30} color={color} strokeWidth={2} />
        </View>
      </View>
      <Text variant="headlineSm" align="center">
        {title}
      </Text>
      <Text variant="bodyMd" tone="muted" align="center" style={{ maxWidth: 300 }}>
        {body}
      </Text>
      {action ? (
        <Button label={action.label} icon={action.icon} onPress={action.onPress} size="md" style={{ marginTop: theme.spacing.md }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 8 },
  iconWrap: { width: 150, height: 120, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
