import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { countActiveFilters, isApproximatePlace, formatShortDate, FEATURED_CITIES, getCountdown, getSport, priceSummary, racesLabel, SPORT_LIST, type SportSlug } from '@impulsove/shared';
import { ChevronRight, MapPinOff, SlidersHorizontal } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openEdition } from '@/components/events/EventCard';
import { FiltersSheet } from '@/components/events/FiltersSheet';
import { SaveButton } from '@/components/events/SaveButton';
import { TAB_BAR_HEIGHT } from '@/components/layout/TabBar';
import { EventsMap, type EventsMapHandle } from '@/components/map/EventsMap';
import { Chip, CountdownBadge, EmptyState, IconButton, PressableScale, SportBadge, SportCover, sportIcon, Surface, Text } from '@/components/ui';
import { useFilterArgs, useMapEditions } from '@/data';
import { useFilters } from '@/state/filters';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

export default function MapScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { filters, draft, set } = useFilters();
  const { prefs } = usePreferences();
  const args = useFilterArgs(filters);
  const editions = useMapEditions(args);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapRef = useRef<EventsMapHandle>(null);
  const filtersRef = useRef<BottomSheetModal>(null);
  // Con un solo estado elegido, el mapa arranca centrado en él.
  const city = prefs.states.length === 1 ? FEATURED_CITIES.find((c) => (c.states as readonly string[]).includes(prefs.states[0]!)) : undefined;
  const selected = editions.data?.find((e) => e.id === selectedId) ?? null;
  const bottomInset = TAB_BAR_HEIGHT + insets.bottom;
  const counts = SPORT_LIST.reduce<Record<string, number>>((acc, s) => {
    acc[s.slug] = (editions.data ?? []).filter((e) => e.sport_slug === s.slug).length;
    return acc;
  }, {});

  const toggleSport = (slug: SportSlug) => set({ sports: draft.sports.includes(slug) ? draft.sports.filter((s) => s !== slug) : [...draft.sports, slug] });

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <EventsMap
        ref={mapRef}
        editions={editions.data ?? []}
        selectedId={selectedId}
        onSelect={setSelectedId}
        bottomInset={bottomInset + (selected ? 140 : 0)}
        initialRegion={city ? { latitude: city.lat, longitude: city.lng, latitudeDelta: 0.35, longitudeDelta: 0.35 } : undefined}
      />

      {/* Controles flotantes */}
      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, alignItems: 'center' }}>
          <IconButton
            icon={SlidersHorizontal}
            appearance="glass"
            accessibilityLabel="Filtros"
            onPress={() => filtersRef.current?.present()}
          />
          {SPORT_LIST.filter((s) => s.slug !== 'run-clubs').map((s) => (
            <Chip
              key={s.slug}
              size="sm"
              label={s.name}
              icon={sportIcon(s.slug)}
              accent={s.color}
              onAccent={s.onColor}
              selected={draft.sports.includes(s.slug)}
              count={counts[s.slug] || undefined}
              onPress={() => toggleSport(s.slug)}
            />
          ))}
        </ScrollView>
      </View>

      {editions.isSuccess && editions.data.length === 0 ? (
        <View style={[styles.emptyWrap, { bottom: bottomInset + 16 }]}>
          <Surface level="elevated">
            {countActiveFilters(draft) > 0 ? (
              <EmptyState icon={MapPinOff} title="Sin eventos en el mapa" body="No hay eventos con ubicación para estos filtros." action={{ label: 'Quitar filtros de deporte', onPress: () => set({ sports: [] }) }} />
            ) : (
              <EmptyState icon={MapPinOff} title="Todavía no hay pines" body="Los eventos publicados aún no tienen ubicación exacta. Los encuentras en Explorar." />
            )}
          </Surface>
        </View>
      ) : null}

      {/* Tarjeta sincronizada con el pin seleccionado */}
      {selected ? (
        <Animated.View
          key={selected.id}
          entering={FadeInDown.springify().damping(18)}
          exiting={FadeOutDown.duration(150)}
          style={[styles.cardWrap, { bottom: bottomInset + 12 }]}
        >
          <PressableScale onPress={() => openEdition(selected)} scaleTo={0.98} accessibilityLabel={`Abrir ${selected.title}`}>
            <Surface level="elevated" style={styles.card} accentBorder={`${getSport(selected.sport_slug).color}55`}>
              <SportCover sportSlug={selected.sport_slug} seed={selected.slug} imageUrl={selected.cover_image_url} scrim="none" watermark={false} style={styles.thumb} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <SportBadge slug={selected.sport_slug} />
                  <CountdownBadge label={getCountdown(selected.starts_at).label} />
                </View>
                <Text variant="titleMd" numberOfLines={2} style={{ paddingRight: 28 }}>{selected.title}</Text>
                <Text variant="monoSm" tone="muted" numberOfLines={1}>
                  {formatShortDate(selected.starts_at)} · {racesLabel(selected.races)}
                </Text>
                {isApproximatePlace(selected.venue_name, selected.city) ? (
                  <Text variant="bodySm" tone="muted">Ubicación aproximada</Text>
                ) : null}
                {priceSummary(selected) ? (
                  <Text variant="monoSm" color={selected.is_free ? theme.colors.secondary : theme.colors.primary}>{priceSummary(selected)}</Text>
                ) : null}
              </View>
              <ChevronRight size={20} color={theme.colors.onSurfaceMuted} style={{ marginTop: 40 }} />
            </Surface>
          </PressableScale>
          <View style={styles.mapSave}>
            <SaveButton edition={selected} appearance="surface" size={36} />
          </View>
        </Animated.View>
      ) : null}

      <FiltersSheet sheetRef={filtersRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  cardWrap: { position: 'absolute', left: 16, right: 16 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  mapSave: { position: 'absolute', top: 12, right: 12 },
  thumb: { width: 72, height: 72, borderRadius: 12 },
  emptyWrap: { position: 'absolute', left: 16, right: 16 },
});

