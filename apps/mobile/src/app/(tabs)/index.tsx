import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CATEGORY_META, countActiveFilters, SPORT_CATEGORIES, SPORT_LIST, type EditionCardRow, type SportCategory, type SportSlug } from '@rutave/shared';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { ChevronDown, MapPin, Search, SearchX, SlidersHorizontal, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CitySheet } from '@/components/events/CitySheet';
import { EventCard } from '@/components/events/EventCard';
import { FeaturedCard } from '@/components/events/FeaturedCard';
import { FiltersSheet } from '@/components/events/FiltersSheet';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TAB_BAR_HEIGHT } from '@/components/layout/TabBar';
import {
  AmbientGlow,
  Chip,
  EmptyState,
  EventCardSkeleton,
  FeedSkeleton,
  IconButton,
  PressableScale,
  SectionHeader,
  sportIcon,
  Text,
} from '@/components/ui';
import { useEditionCount, useFeatured, useFeed, useFilterArgs } from '@/data';
import { isDemoMode } from '@/lib/env';
import { useFilters } from '@/state/filters';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

export default function ExploreScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { filters, draft, set, reset } = useFilters();
  const { cityLabel } = usePreferences();
  const filtersRef = useRef<BottomSheetModal>(null);
  const cityRef = useRef<BottomSheetModal>(null);

  // Búsqueda con debounce: no golpear la red en cada tecla (datos móviles).
  const [query, setQuery] = useState(draft.query);
  useEffect(() => {
    const id = setTimeout(() => set({ query }), 300);
    return () => clearTimeout(id);
  }, [query, set]);

  const args = useFilterArgs(filters);
  const feed = useFeed(args);
  const count = useEditionCount(args);
  const featured = useFeatured(useFilterArgs({ ...filters, query: '' }));
  const rows = useMemo(() => feed.data?.pages.flat() ?? [], [feed.data]);
  const activeFilters = countActiveFilters(draft);
  const showFeatured = !filters.query && activeFilters === 0 && (featured.data?.length ?? 0) > 0;

  const selectSport = (slug: SportSlug | null) => {
    if (slug === 'run-clubs') return router.navigate('/grupos');
    set({ sports: slug ? (draft.sports.length === 1 && draft.sports[0] === slug ? [] : [slug]) : [] });
  };

  const selectCategory = (category: SportCategory | 'all') => set({ category, sports: [] });
  const visibleSports = SPORT_LIST.filter((s) => draft.category === 'all' || s.category === draft.category);

  const header = (
    <View style={{ gap: theme.spacing.xl, paddingBottom: theme.spacing.lg }}>
      {showFeatured ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={width - 32 + 12}
          decelerationRate="fast"
          contentContainerStyle={{ gap: 12, paddingHorizontal: theme.spacing.page }}
        >
          {featured.data!.map((e) => (
            <FeaturedCard key={e.id} edition={e} width={featured.data!.length > 1 ? width - 48 : width - 32} />
          ))}
        </ScrollView>
      ) : null}
      <View style={{ paddingHorizontal: theme.spacing.page }}>
        <SectionHeader
          index="01"
          title={filters.query ? 'Resultados' : 'Próximos eventos'}
          meta={count.data != null ? `${count.data} en ${cityLabel === 'Todo el país' ? 'Venezuela' : cityLabel}` : undefined}
        />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Cabecera fija: ciudad activa, búsqueda, filtros y deportes */}
      <View style={{ paddingTop: insets.top + 8, gap: 12, paddingBottom: 12 }}>
        <AmbientGlow cy={0} intensity={0.13} />
        <View style={[styles.row, { paddingHorizontal: theme.spacing.page }]}>
          <View style={{ flex: 1 }}>
            <Text variant="titleMd">
              Ruta<Text variant="titleMd" tone="primary">VE</Text>
              {isDemoMode ? <Text variant="monoSm" tone="tertiary">  · demo</Text> : null}
            </Text>
            <PressableScale
              onPress={() => cityRef.current?.present()}
              style={styles.cityBtn}
              accessibilityLabel={`Ciudad activa: ${cityLabel}. Cambiar ciudad`}
              hitSlop={8}
            >
              <MapPin size={16} color={theme.colors.primary} strokeWidth={2.5} />
              <Text variant="headlineSm">{cityLabel}</Text>
              <ChevronDown size={18} color={theme.colors.onSurfaceMuted} strokeWidth={2.5} />
            </PressableScale>
          </View>
        </View>

        <View style={[styles.row, { paddingHorizontal: theme.spacing.page, gap: 8 }]}>
          <View style={[styles.search, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
            <Search size={18} color={theme.colors.onSurfaceMuted} strokeWidth={2.25} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar carreras, ciudades u organizadores"
              placeholderTextColor={theme.colors.onSurfaceMuted}
              style={[styles.searchInput, { color: theme.colors.onSurface, fontFamily: 'InstrumentSans_400Regular' }]}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Buscar eventos"
            />
            {query ? (
              <PressableScale onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                <X size={16} color={theme.colors.onSurfaceMuted} strokeWidth={2.5} />
              </PressableScale>
            ) : null}
          </View>
          <IconButton
            icon={SlidersHorizontal}
            accessibilityLabel={activeFilters ? `Filtros, ${activeFilters} activos` : 'Filtros'}
            badge={activeFilters || undefined}
            size={48}
            onPress={() => filtersRef.current?.present()}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: theme.spacing.page }} accessibilityLabel="Familias de deportes">
          <Chip size="sm" label="Todo el deporte" selected={draft.category === 'all'} onPress={() => selectCategory('all')} />
          {SPORT_CATEGORIES.map((c) => (
            <Chip key={c} size="sm" label={CATEGORY_META[c].label} selected={draft.category === c} onPress={() => selectCategory(c)} />
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: theme.spacing.page }} accessibilityLabel="Deportes">
          <Chip size="sm" label="Todos" selected={draft.sports.length === 0} onPress={() => selectSport(null)} />
          {visibleSports.map((s) => (
            <Chip
              key={s.slug}
              size="sm"
              label={s.name}
              icon={sportIcon(s.slug)}
              accent={s.color}
              onAccent={s.onColor}
              selected={draft.sports.includes(s.slug)}
              onPress={() => selectSport(s.slug)}
            />
          ))}
        </ScrollView>
      </View>

      {feed.isPending ? (
        <View style={{ paddingHorizontal: theme.spacing.page, paddingTop: 8 }}>
          <FeedSkeleton count={2} />
        </View>
      ) : feed.isError && rows.length === 0 ? (
        <ErrorState error={feed.error} onRetry={() => feed.refetch()} />
      ) : (
        <FlashList<EditionCardRow>
          data={rows}
          keyExtractor={(e) => e.id}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: theme.spacing.page, paddingBottom: theme.spacing.lg }}>
              <EventCard edition={item} />
            </View>
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <EmptyState
              icon={SearchX}
              title="No hay eventos con estos filtros"
              body={`Prueba con otra fecha, distancia o amplía la búsqueda a todo el país.`}
              action={{ label: 'Limpiar filtros', onPress: () => { setQuery(''); reset(); } }}
            />
          }
          ListFooterComponent={
            feed.isFetchingNextPage ? (
              <View style={{ paddingHorizontal: theme.spacing.page }}>
                <EventCardSkeleton />
              </View>
            ) : null
          }
          onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
          onEndReachedThreshold={0.6}
          refreshControl={
            <RefreshControl
              refreshing={feed.isRefetching && !feed.isFetchingNextPage}
              onRefresh={() => {
                feed.refetch();
                featured.refetch();
                count.refetch();
              }}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
              progressBackgroundColor={theme.colors.surfaceElevated}
            />
          }
          contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        />
      )}

      <FiltersSheet sheetRef={filtersRef} />
      <CitySheet sheetRef={cityRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  cityBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 2 },
  search: { flex: 1, height: 48, borderRadius: 24, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  searchInput: { flex: 1, fontSize: 15, height: '100%' },
});
