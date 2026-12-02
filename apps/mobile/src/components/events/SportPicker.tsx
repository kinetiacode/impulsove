import { groupedSports, type SportSlug } from '@rutave/shared';
import { View } from 'react-native';
import { Chip, sportIcon, Text } from '@/components/ui';
import { useTheme } from '@/theme';

/**
 * Selector de deportes agrupado por familia (Resistencia, Equipo, Raqueta…).
 * Con 18 deportes, una lista plana es ilegible: los encabezados dan orden.
 */
export function SportPicker({
  selected,
  onToggle,
  size = 'sm',
  exclude = [],
}: {
  selected: readonly SportSlug[];
  onToggle: (slug: SportSlug) => void;
  size?: 'sm' | 'md';
  /** Deportes que no se ofrecen (p. ej. `run-clubs` en eventos). */
  exclude?: readonly SportSlug[];
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 14 }}>
      {groupedSports().map((group) => {
        const sports = group.sports.filter((s) => !exclude.includes(s.slug));
        if (sports.length === 0) return null;
        return (
          <View key={group.category} style={{ gap: 8 }}>
            <Text variant="labelSm" color={theme.colors.onSurfaceMuted}>
              {group.label}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {sports.map((s) => (
                <Chip
                  key={s.slug}
                  size={size}
                  label={s.name}
                  icon={sportIcon(s.slug)}
                  accent={s.color}
                  onAccent={s.onColor}
                  selected={selected.includes(s.slug)}
                  onPress={() => onToggle(s.slug)}
                />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}
