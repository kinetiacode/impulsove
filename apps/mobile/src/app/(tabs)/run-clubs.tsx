import { caracasParts, statesForCities, WEEKDAYS_SHORT, type RunClubCardRow } from '@impulsove/shared';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Globe2, PlusCircle, Users } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RunClubCard } from '@/components/events/RunClubCard';
import { ErrorState } from '@/components/feedback/ErrorState';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { TAB_BAR_HEIGHT } from '@/components/layout/TabBar';
import { Chip, EmptyState, PressableScale, Skeleton, SkeletonGroup, Surface, Text, withAlpha } from '@/components/ui';
import { useRunClubs } from '@/data';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

/** Lunes primero (como lo lee la gente), aunque la BD use 0 = domingo. */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function RunClubsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const lime = theme.colors.secondary;
  const { cities, cityLabel } = usePreferences();
  const clubs = useRunClubs();
  const today = caracasParts(new Date()).weekday;
  const [day, setDay] = useState<number | null>(null);
  const [nationwide, setNationwide] = useState(cities.length === 0);

  const states = useMemo(() => (nationwide ? [] : statesForCities(cities)), [nationwide, cities]);
  const rows = useMemo(() => {
    const list = (clubs.data ?? []).filter((c) => (states.length ? states.includes(c.state as never) : true) && (day == null || c.day_of_week === day));
    // Primero la sesión más cercana a hoy.
    return list.sort((a, b) => (a.day_of_week - today + 7) % 7 - (b.day_of_week - today + 7) % 7 || a.start_time.localeCompare(b.start_time));
  }, [clubs.data, states, day, today]);

  const header = (
    <View style={{ gap: 14, paddingBottom: 16 }}>
      <ScreenHeader eyebrow="02 — COMUNIDAD" title="Run Clubs" subtitle="Entrena en comunidad cada semana, 100 % gratis." glowColor={lime} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        <Chip size="sm" label="Todos" accent={lime} onAccent={theme.colors.onSecondary} selected={day == null} onPress={() => setDay(null)} />
        {DAY_ORDER.map((d) => (
          <Chip
            key={d}
            size="sm"
            label={d === today ? `${WEEKDAYS_SHORT[d]} · Hoy` : WEEKDAYS_SHORT[d]!}
            accent={lime}
            onAccent={theme.colors.onSecondary}
            selected={day === d}
            onPress={() => setDay(day === d ? null : d)}
          />
        ))}
      </ScrollView>
      {cities.length > 0 ? (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
          <Chip size="sm" label={`Solo ${cityLabel}`} selected={!nationwide} onPress={() => setNationwide(false)} />
          <Chip size="sm" label="Todo el país" icon={Globe2} selected={nationwide} onPress={() => setNationwide(true)} />
        </View>
      ) : null}
    </View>
  );

  const footer = (
    <PressableScale
      onPress={() => router.push({ pathname: '/reportar', params: { type: 'new_club' } })}
      style={{ paddingHorizontal: 16, paddingTop: 8 }}
      accessibilityRole="button"
      accessibilityLabel="¿Tienes un run club? Agrégalo gratis"
    >
      <Surface style={styles.cta} accentBorder={withAlpha(lime, 0.35)}>
        <PlusCircle size={22} color={lime} strokeWidth={2.25} />
        <View style={{ flex: 1 }}>
          <Text variant="titleMd">¿Tienes un run club?</Text>
          <Text variant="bodySm" tone="muted">Agrégalo gratis y llega a deportistas de tu ciudad.</Text>
        </View>
        <Text variant="labelLg" color={lime}>Agregar →</Text>
      </Surface>
    </PressableScale>
  );

  if (clubs.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        {header}
        <SkeletonGroup>
          <View style={{ paddingHorizontal: 16, gap: 12 }}>
            <Skeleton height={190} radius={16} />
            <Skeleton height={190} radius={16} />
          </View>
        </SkeletonGroup>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {clubs.isError && !clubs.data ? (
        <>
          {header}
          <ErrorState error={clubs.error} onRetry={() => clubs.refetch()} />
        </>
      ) : (
        <FlashList<RunClubCardRow>
          data={rows}
          keyExtractor={(c) => c.id}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
              <RunClubCard club={item} />
            </View>
          )}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          ListEmptyComponent={
            <EmptyState
              icon={Users}
              accent={lime}
              title={day == null ? 'Aún no hay run clubs aquí' : `Sin run clubs los ${WEEKDAYS_SHORT[day]?.toLowerCase()}`}
              body={nationwide ? 'Prueba con otro día de la semana.' : `Mira los run clubs de todo el país o sugiere uno de ${cityLabel}.`}
              action={nationwide ? { label: 'Ver todos los días', onPress: () => setDay(null) } : { label: 'Ver todo el país', onPress: () => setNationwide(true) }}
            />
          }
          refreshControl={<RefreshControl refreshing={clubs.isRefetching} onRefresh={() => void clubs.refetch()} tintColor={lime} colors={[lime]} />}
          contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cta: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
});
