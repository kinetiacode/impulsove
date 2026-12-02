import { getCountdown } from '@impulsove/shared';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from '@/theme';

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export interface CountdownDisplayProps {
  startsAt: string;
  /** Incluye segundos (tick cada 1 s). Sin segundos el tick es cada 30 s: menos batería. */
  showSeconds?: boolean;
  size?: 'md' | 'lg';
  color?: string;
}

/** Contador vivo DD : HH : MM (: SS) en Red Hat Mono con números tabulares. */
export function CountdownDisplay({ startsAt, showSeconds = false, size = 'lg', color }: CountdownDisplayProps) {
  const theme = useTheme();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), showSeconds ? 1000 : 30_000);
    return () => clearInterval(id);
  }, [showSeconds]);

  const c = getCountdown(startsAt, now);
  const fg = color ?? theme.colors.onBackground;

  if (c.isPast || c.isToday) {
    return (
      <Text variant={size === 'lg' ? 'monoLg' : 'monoMd'} color={c.isPast ? theme.colors.onSurfaceMuted : theme.colors.tertiary}>
        {c.isPast ? 'FINALIZADO' : '¡ES HOY!'}
      </Text>
    );
  }

  const units: [string, string][] = [
    [pad(c.days), 'DÍAS'],
    [pad(c.hours), 'HRS'],
    [pad(c.minutes), 'MIN'],
  ];
  if (showSeconds) units.push([pad(c.seconds), 'SEG']);

  return (
    <View
      style={styles.row}
      accessibilityRole="timer"
      accessibilityLabel={`Faltan ${c.days} días, ${c.hours} horas y ${c.minutes} minutos`}
    >
      {units.map(([value, label], i) => (
        <View key={label} style={styles.row}>
          {i > 0 ? (
            <Text variant={size === 'lg' ? 'monoLg' : 'monoMd'} color={theme.colors.outlineStrong} style={styles.sep}>
              :
            </Text>
          ) : null}
          <View style={styles.unit}>
            <Text variant={size === 'lg' ? 'monoLg' : 'monoMd'} color={fg}>
              {value}
            </Text>
            <Text variant="labelSm" tone="muted">
              {label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  unit: { alignItems: 'center', minWidth: 40 },
  sep: { marginHorizontal: 4 },
});
