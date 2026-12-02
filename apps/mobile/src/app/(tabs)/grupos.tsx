import { caracasParts, getSport, statesForCities, WEEKDAYS_SHORT, type RunClubCardRow, type SportSlug } from '@rutave/shared';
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
import { Chip, EmptyState, PressableScale, Skeleton, SkeletonGroup, sportIcon, Surface, Text, withAlpha } from '@/components/ui';
import { useRunClubs } from '@/data';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

/** Lunes primero (como lo lee la gente), aunque la BD use 0 = domingo. */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

/**
 * Grupos y clubes recurrentes y gratuitos de cualquier deporte: run clubs, pichangas de fútbol,
 * cancha libre de baloncesto, voleibol de playa, pádel social…
 */
export default function GroupsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { cities, cityLabel } = usePreferences();
  const groups = useRunClubs();
  const today = caracasParts(new Date()).weekday;
  const [day, setDay] = useState<number | null>(null);
  const [sport, setSport] = useState<SportSlug | null>(null);
  const [nationwide, setNationwide] = useState(cities.length === 0);
  const accent = sport && sport !== 'run-clubs' ? getSport(sport).color : theme.colors.secondary;
  const onAccent = sport && sport !== 'run-clubs' ? getSport(sport).onColor : theme.colors.onSecondary;

  const states = useMemo(() => (nationwide ? [] : statesForCities(cities)), [nationwide, cities]);

  // Solo ofrecemos los deportes que realmente tienen grupos (nunca un chip que lleve a una pantalla vacía).
  const availableSports = useMemo(() => {
    const seen = new Map<string, number>();
    (groups.data ?? []).forEach((g) => seen.set(g.sport_slug, (seen.get(g.sport_slug) ?? 0) + 1));
    return [...seen.entries()].map(([slug, count]) => ({ meta: getSport(slug), count })).sort((a, b) => a.meta.sortOrder - b.meta.sortOrder);
  }, [groups.data]);

  const rows = useMemo(() => {
    const list = (groups.data ?? []).filter(
      (c) =>
        (states.length ? states.includes(c.state as never) : true) &&
        (day == null || c.day_of_week === day) &&
        (sport == null || c.sport_slug === sport),
    );
    // Primero la sesión más cercana a hoy.
    return list.sort((a, b) => ((a.day_of_week - today + 7) % 7) - ((b.day_of_week - today + 7) % 7) || a.start_time.localeCompare(b.start_time));
  }, [groups.data, states, day, sport, today]);

  const header = (
    <View style={{ gap: 14, paddingBottom: 16 }}>
      <ScreenHeader eyebrow="02 — COMUNIDAD" title="Grupos" subtitle="Entrena y juega en comunidad cada semana, 100 % gratis." glowColor={accent} />
      {availableSports.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} accessibilityLabel="Deportes de los grupos">
          <Chip size="sm" label="Todos" selected={sport == null} onPress={() => setSport(null)} />
          {availableSports.map(({ meta, count }) => (
            <Chip
              key={meta.slug}
              size="sm"
              label={meta.slug === 'run-clubs' ? 'Run Clubs' : meta.name}
              icon={sportIcon(meta.slug)}
              accent={meta.slug === 'run-clubs' ? theme.colors.secondary : meta.color}
              onAccent={meta.slug === 'run-clubs' ? theme.colors.onSecondary : meta.onColor}
              count={count}
              selected={sport === meta.slug}
              onPress={() => setSport(sport === meta.slug ? null : meta.slug)}
            />
          ))}
        </ScrollView>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} accessibilityLabel="Día de la semana">
        <Chip size="sm" label="Cualquier día" accent={accent} onAccent={onAccent} selected={day == null} onPress={() => setDay(null)} />
        {DAY_ORDER.map((d) => (
          <Chip
            key={d}
            size="sm"
            label={d === today ? `${WEEKDAYS_SHORT[d]} · Hoy` : WEEKDAYS_SHORT[d]!}
            accent={accent}
            onAccent={onAccent}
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
      accessibilityLabel="¿Tienes un grupo o club? Agrégalo gratis"
    >
      <Surface style={styles.cta} accentBorder={withAlpha(accent, 0.35)}>
        <PlusCircle size={22} color={accent} strokeWidth={2.25} />
        <View style={{ flex: 1 }}>
          <Text variant="titleMd">¿Tienes un grupo o club?</Text>
          <Text variant="bodySm" tone="muted">Agrégalo gratis y llega a jugadores de tu ciudad.</Text>
        </View>
        <Text variant="labelLg" color={accent}>Agregar →</Text>
      </Surface>
    </PressableScale>
  );

  if (groups.isPending) {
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

  const sportName = sport ? (sport === 'run-clubs' ? 'run clubs' : getSport(sport).name.toLowerCase()) : 'grupos';

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {groups.isError && !groups.data ? (
        <>
          {header}
          <ErrorState error={groups.error} onRetry={() => groups.refetch()} />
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
              accent={accent}
              title={day == null ? `Aún no hay ${sportName} aquí` : `Sin ${sportName} los ${WEEKDAYS_SHORT[day]?.toLowerCase()}`}
              body={nationwide ? 'Prueba con otro día o con otro deporte.' : `Mira los grupos de todo el país o sugiere uno de ${cityLabel}.`}
              action={
                nationwide
                  ? { label: 'Quitar filtros', onPress: () => { setDay(null); setSport(null); } }
                  : { label: 'Ver todo el país', onPress: () => setNationwide(true) }
              }
            />
          }
          refreshControl={<RefreshControl refreshing={groups.isRefetching} onRefresh={() => void groups.refetch()} tintColor={accent} colors={[accent]} />}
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
