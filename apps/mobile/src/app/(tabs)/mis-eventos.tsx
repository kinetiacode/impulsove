import { formatDateBlock, formatEventDateTime, getCountdown, getSport, nextUpLabel, normalizeFormat, racesLabel, type EditionCardRow } from '@rutave/shared';
import { router } from 'expo-router';
import { Bookmark, CalendarPlus, Compass, MapPin, Share2, Smartphone } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openEdition } from '@/components/events/EventCard';
import { useToast } from '@/components/feedback/Toast';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { TAB_BAR_HEIGHT } from '@/components/layout/TabBar';
import {
  AmbientGlow,
  Badge,
  Button,
  CountdownDisplay,
  EmptyState,
  IconButton,
  PressableScale,
  SectionHeader,
  SportCover,
  Surface,
  Text,
} from '@/components/ui';
import { useEditionsByIds } from '@/data';
import { addEditionToCalendar, shareEditionWhatsApp } from '@/lib/actions';
import { useFavorites } from '@/state/favorites';
import { useTheme } from '@/theme';

export default function MyEventsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { ids, snapshots, refreshSnapshots, toggle } = useFavorites();
  const fresh = useEditionsByIds(ids);

  // Mantener la copia local al día para el modo offline.
  useEffect(() => {
    if (fresh.data) refreshSnapshots(fresh.data);
  }, [fresh.data, refreshSnapshots]);

  const { upcoming, past } = useMemo(() => {
    const byId = new Map<string, EditionCardRow>();
    ids.forEach((id) => snapshots[id] && byId.set(id, snapshots[id]!));
    fresh.data?.forEach((e) => byId.set(e.id, e));
    const all = [...byId.values()].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
    return {
      upcoming: all.filter((e) => !getCountdown(e.starts_at).isPast && e.status !== 'cancelled'),
      past: all.filter((e) => getCountdown(e.starts_at).isPast || e.status === 'cancelled'),
    };
  }, [ids, snapshots, fresh.data]);

  const next = upcoming[0];

  async function agendar(e: EditionCardRow) {
    const r = await addEditionToCalendar(e);
    if (r === 'saved') toast('Agendado con recordatorios 48 h y 12 h antes');
    else if (r === 'denied') toast('Activa el permiso de calendario en los ajustes del teléfono', 'info');
    else if (r === 'error' || r === 'unavailable') toast('No se pudo agendar en este teléfono', 'error');
  }

  if (ids.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <ScreenHeader eyebrow="04 — TU CALENDARIO" title="Mis Eventos" />
        <View style={{ flex: 1, justifyContent: 'center', paddingBottom: TAB_BAR_HEIGHT }}>
          <EmptyState
            icon={Bookmark}
            title="Aún no guardas carreras"
            body="Toca el marcador en cualquier evento y aparecerá aquí con su cuenta regresiva. No necesitas cuenta."
            action={{ label: 'Explorar eventos', icon: Compass, onPress: () => router.navigate('/') }}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24, gap: 24 }}
      refreshControl={<RefreshControl refreshing={fresh.isRefetching} onRefresh={() => void fresh.refetch()} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader eyebrow="04 — TU CALENDARIO" title="Mis Eventos" />

      {next ? (
        <Animated.View entering={FadeInDown.duration(350)} style={{ paddingHorizontal: 16 }}>
          <View style={[styles.hero, { borderColor: `${getSport(next.sport_slug).color}55` }]}>
            <SportCover sportSlug={next.sport_slug} seed={next.slug} imageUrl={next.cover_image_url} scrim="strong" style={StyleSheet.absoluteFill} />
            <AmbientGlow intensity={0.2} cx={0.2} cy={0.9} bleed={0} />
            <View style={{ padding: 18, gap: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text variant="labelSm" color="#FF8559">{nextUpLabel(normalizeFormat(next.format))}</Text>
                <Badge label={next.city ?? 'Venezuela'} color="#F5F6F7" appearance="glass" icon={MapPin} />
              </View>
              <Text variant="headlineMd" color="#F5F6F7" numberOfLines={2}>{next.title}</Text>
              <CountdownDisplay startsAt={next.starts_at} color="#F5F6F7" />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Ver ficha" size="md" style={{ flex: 1 }} onPress={() => openEdition(next)} />
                <Button label="Compartir" icon={Share2} size="md" variant="whatsapp" style={{ flex: 1 }} onPress={() => shareEditionWhatsApp(next)} />
              </View>
            </View>
          </View>
        </Animated.View>
      ) : null}

      {upcoming.length > 0 ? (
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          <SectionHeader index="01" title="Guardados" meta={`${upcoming.length}`} />
          {upcoming.map((e) => (
            <SavedRow key={e.id} edition={e} onAgendar={() => agendar(e)} onRemove={() => { toggle(e); toast('Quitado de Mis Eventos', 'info'); }} />
          ))}
        </View>
      ) : (
        <View style={{ paddingHorizontal: 16 }}>
          <Surface>
            <EmptyState
              icon={Compass}
              title="Todas tus carreras guardadas ya pasaron"
              body="Busca la próxima y guárdala para ver su cuenta regresiva aquí."
              action={{ label: 'Explorar eventos', onPress: () => router.navigate('/') }}
            />
          </Surface>
        </View>
      )}

      {past.length > 0 ? (
        <View style={{ paddingHorizontal: 16, gap: 12, opacity: 0.7 }}>
          <SectionHeader index="02" title="Finalizados o cancelados" meta={`${past.length}`} />
          {past.map((e) => (
            <SavedRow key={e.id} edition={e} finished onRemove={() => { toggle(e); toast('Quitado de Mis Eventos', 'info'); }} />
          ))}
        </View>
      ) : null}

      <View style={styles.note}>
        <Smartphone size={16} color={theme.colors.onSurfaceMuted} />
        <Text variant="bodySm" tone="muted">Guardados en este teléfono sin necesidad de registro.</Text>
      </View>
    </ScrollView>
  );
}

function SavedRow({ edition: e, finished, onAgendar, onRemove }: { edition: EditionCardRow; finished?: boolean; onAgendar?: () => void; onRemove: () => void }) {
  const theme = useTheme();
  const block = formatDateBlock(e.starts_at);
  const sport = getSport(e.sport_slug);
  return (
    <Animated.View layout={LinearTransition.springify().damping(18)}>
      <Surface style={styles.row}>
        <PressableScale onPress={() => openEdition(e)} scaleTo={0.985} style={styles.rowMain} accessibilityLabel={`${e.title}, ${formatEventDateTime(e.starts_at)}`}>
          <View style={[styles.dateBlock, { backgroundColor: theme.colors.surfaceElevated, borderColor: `${sport.color}55` }]}>
            <Text variant="labelSm" color={sport.color}>{block.month}</Text>
            <Text variant="monoLg" style={{ fontSize: 22, lineHeight: 26 }}>{block.day}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="titleMd" numberOfLines={1}>{e.title}</Text>
            <Text variant="bodySm" tone="muted" numberOfLines={1}>
              {[e.format === 'race' ? racesLabel(e.races) : e.round_label, e.city].filter(Boolean).join(' · ')}
            </Text>
            <Text variant="monoSm" color={finished ? theme.colors.onSurfaceMuted : theme.colors.primary}>
              {e.status === 'cancelled' ? 'Cancelado' : getCountdown(e.starts_at).label}
            </Text>
          </View>
        </PressableScale>
          {onAgendar ? <IconButton icon={CalendarPlus} size={38} accessibilityLabel={`Agendar ${e.title}`} onPress={onAgendar} /> : null}
          <IconButton icon={Bookmark} size={38} active activeColor={theme.colors.primary} accessibilityLabel={`Quitar ${e.title} de Mis Eventos`} onPress={onRemove} />
      </Surface>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, overflow: 'hidden', borderWidth: 1, minHeight: 250 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  dateBlock: { width: 56, height: 60, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
});
