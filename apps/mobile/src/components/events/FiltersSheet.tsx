import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
  type BottomSheetFooterProps,
} from '@gorhom/bottom-sheet';
import {
  COST_OPTIONS,
  DATE_RANGES,
  DISTANCE_BUCKETS,
  SPORT_LIST,
  type CostFilter,
  type DateRange,
  type DistanceBucket,
  type EventFilters,
  type SportSlug,
} from '@impulsove/shared';
import { useCallback, useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chip, PressableScale, sportIcon, Text } from '@/components/ui';
import { useEditionCount, useFilterArgs } from '@/data';
import { haptics } from '@/lib/haptics';
import { useFilters } from '@/state/filters';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

/** Estados con más actividad deportiva (orden del Stitch). */
const STATE_OPTIONS = ['Distrito Capital', 'Miranda', 'Carabobo', 'Anzoátegui', 'Zulia', 'Mérida', 'Lara', 'La Guaira'];

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/**
 * Bottom sheet de filtros: edita una copia local y solo aplica al tocar "Ver N eventos".
 * El conteo del CTA es el real de la base de datos (count_editions) con los filtros en edición.
 */
export function FiltersSheet({ sheetRef, includeSports = true }: { sheetRef: RefObject<BottomSheetModal | null>; includeSports?: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { draft, replace } = useFilters();
  const { cities } = usePreferences();
  const [local, setLocal] = useState<EventFilters>(draft);
  const effective = { ...local, cities };
  const args = useFilterArgs(effective);
  const count = useEditionCount(args);

  const set = (patch: Partial<EventFilters>) => {
    haptics.selection();
    setLocal((prev) => ({ ...prev, ...patch }));
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.6} />,
    [],
  );

  const n = count.data;
  const ctaLabel = n == null ? 'Ver eventos' : n === 0 ? 'Sin resultados' : `Ver ${n} ${n === 1 ? 'evento' : 'eventos'}`;

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12, backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.outline }]}>
          <Button
            label={ctaLabel}
            fullWidth
            loading={count.isFetching && n == null}
            disabled={n === 0}
            onPress={() => {
              replace(local);
              sheetRef.current?.dismiss();
            }}
          />
        </View>
      </BottomSheetFooter>
    ),
    [ctaLabel, count.isFetching, n, insets.bottom, theme, replace, local, sheetRef],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={['88%']}
      enableDynamicSizing={false}
      onChange={(index) => {
        if (index === 0) setLocal(draft);
      }}
      backdropComponent={renderBackdrop}
      footerComponent={renderFooter}
      backgroundStyle={{ backgroundColor: theme.colors.surfaceElevated, borderRadius: 28 }}
      handleIndicatorStyle={{ backgroundColor: theme.colors.outlineStrong, width: 44 }}
      accessibilityLabel="Filtros de eventos"
    >
      <View style={styles.header}>
        <Text variant="headlineMd">Filtrar eventos</Text>
        <PressableScale
          onPress={() => set({ sports: [], states: [], cost: 'all', distances: [], dateRange: 'any' })}
          hitSlop={10}
          accessibilityRole="button"
        >
          <Text variant="labelLg" tone="primary">Limpiar</Text>
        </PressableScale>
      </View>
      <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140, gap: 26 }}>
        <Section index="01" title="Estado">
          <Chip size="sm" label="Todos" selected={local.states.length === 0} onPress={() => set({ states: [] })} />
          {STATE_OPTIONS.map((s) => (
            <Chip key={s} size="sm" label={s} selected={local.states.includes(s)} onPress={() => set({ states: toggle(local.states, s) })} />
          ))}
        </Section>

        {includeSports ? (
          <Section index="02" title="Deporte">
            {SPORT_LIST.filter((s) => s.slug !== 'run-clubs').map((s) => (
              <Chip
                key={s.slug}
                size="sm"
                label={s.name}
                icon={sportIcon(s.slug)}
                accent={s.color}
                onAccent={s.onColor}
                selected={local.sports.includes(s.slug)}
                onPress={() => set({ sports: toggle<SportSlug>(local.sports, s.slug) })}
              />
            ))}
          </Section>
        ) : null}

        <Section index="03" title="Costo">
          <View style={[styles.segment, { backgroundColor: theme.colors.surfaceLowest, borderColor: theme.colors.outline }]}>
            {COST_OPTIONS.map((o) => {
              const active = local.cost === o.value;
              const accent = o.value === 'free' ? theme.colors.secondary : theme.colors.primary;
              return (
                <PressableScale
                  key={o.value}
                  onPress={() => set({ cost: o.value as CostFilter })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  style={[styles.segmentItem, active && { backgroundColor: accent }]}
                >
                  <Text variant="labelLg" color={active ? theme.colors.onPrimary : theme.colors.onSurface}>
                    {o.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </Section>

        <Section index="04" title="Distancia">
          {DISTANCE_BUCKETS.map((d) => (
            <Chip
              key={d.value}
              size="sm"
              label={d.label}
              selected={local.distances.includes(d.value)}
              onPress={() => set({ distances: toggle<DistanceBucket>(local.distances, d.value) })}
            />
          ))}
        </Section>

        <Section index="05" title="Fecha">
          {DATE_RANGES.map((d) => (
            <Chip key={d.value} size="sm" label={d.label} selected={local.dateRange === d.value} onPress={() => set({ dateRange: d.value as DateRange })} />
          ))}
        </Section>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

function Section({ index, title, children }: { index: string; title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Text variant="monoSm" tone="primary">{index}</Text>
        <Text variant="titleMd">{title}</Text>
      </View>
      <View style={styles.wrap}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segment: { flexDirection: 'row', flex: 1, padding: 4, borderRadius: 14, borderWidth: 1 },
  segmentItem: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
