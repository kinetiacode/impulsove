import { formatEventDateTime, getCountdown, normalizeFormat, priceSummary, type EditionCardRow } from '@rutave/shared';
import { router } from 'expo-router';
import { CalendarDays, MapPin } from 'lucide-react-native';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { CountdownBadge, FeaturedBadge, FreeBadge, PressableScale, SportBadge, SportCover, Surface, Text } from '@/components/ui';
import { useTheme } from '@/theme';
import { SaveButton } from './SaveButton';

export function openEdition(e: Pick<EditionCardRow, 'slug'>) {
  router.push({ pathname: '/evento/[slug]', params: { slug: e.slug } });
}

/** Tarjeta del feed: portada + badges + fecha/lugar en mono + distancias + precio. */
export const EventCard = memo(function EventCard({ edition: e }: { edition: EditionCardRow }) {
  const theme = useTheme();
  const countdown = getCountdown(e.starts_at);
  const price = priceSummary(e);
  const place = [e.venue_name, e.city].filter(Boolean).join(' · ');
  // Carreras: distancias. Partidos: jornada. Torneos: primeras categorías.
  const format = normalizeFormat(e.format);
  const chips = format === 'race' ? e.races.slice(0, 4).map((r) => r.label) : format === 'match' ? (e.round_label ? [e.round_label] : []) : e.races.slice(0, 2).map((r) => r.label);
  const extra = format === 'race' ? Math.max(0, e.races.length - 4) : format === 'tournament' ? Math.max(0, e.races.length - 2) : 0;

  return (
    <View>
    <PressableScale
      onPress={() => openEdition(e)}
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={`${e.title}. ${formatEventDateTime(e.starts_at)}. ${place}. ${price ?? ''}`}
      accessibilityHint="Abre la ficha del evento"
    >
      <Surface>
        <SportCover sportSlug={e.sport_slug} seed={e.slug} imageUrl={e.cover_image_url} style={styles.cover}>
          <View style={styles.topRow}>
            <View style={styles.badges}>
              <SportBadge slug={e.sport_slug} appearance="glass" />
              <CountdownBadge label={countdown.label} appearance="glass" />
            </View>
          </View>
          <View style={styles.bottomBadges}>
            {e.is_featured ? <FeaturedBadge /> : null}
            {e.is_free ? <FreeBadge /> : null}
          </View>
        </SportCover>

        <View style={styles.body}>
          <Text variant="headlineSm" numberOfLines={2}>
            {e.title}
          </Text>
          <View style={styles.meta}>
            <CalendarDays size={14} color={theme.colors.onSurfaceMuted} strokeWidth={2.25} />
            <Text variant="monoSm" tone="muted">
              {formatEventDateTime(e.starts_at)}
            </Text>
          </View>
          {place ? (
            <View style={styles.meta}>
              <MapPin size={14} color={theme.colors.onSurfaceMuted} strokeWidth={2.25} />
              <Text variant="bodySm" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                {place}
              </Text>
            </View>
          ) : null}
          <View style={styles.footer}>
            <View style={styles.races}>
              {chips.map((label) => (
                <View key={label} style={[styles.race, { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.outline }]}>
                  <Text variant="monoSm" numberOfLines={1}>{label}</Text>
                </View>
              ))}
              {extra > 0 ? (
                <Text variant="monoSm" tone="muted">
                  +{extra}
                </Text>
              ) : null}
            </View>
            {price ? (
              <Text variant="monoMd" color={e.is_free ? theme.colors.secondary : theme.colors.primary} style={styles.price}>
                {price}
              </Text>
            ) : null}
          </View>
        </View>
      </Surface>
    </PressableScale>
    <View style={styles.save}>
      <SaveButton edition={e} />
    </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cover: { height: 148 },
  save: { position: 'absolute', top: 12, right: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 12 },
  badges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1, paddingRight: 52 },
  bottomBadges: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', gap: 6 },
  body: { padding: 16, gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, gap: 8 },
  races: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1, alignItems: 'center' },
  race: { paddingHorizontal: 8, height: 26, borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  price: { fontFamily: 'RedHatMono_700Bold' },
});
