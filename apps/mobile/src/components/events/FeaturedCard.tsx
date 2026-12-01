import { formatShortDate, getCountdown, priceSummary, type EditionCardRow } from '@impulsove/shared';
import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AmbientGlow, CountdownBadge, FeaturedBadge, PressableScale, SportBadge, SportCover, Text, withAlpha } from '@/components/ui';
import { useTheme } from '@/theme';
import { openEdition } from './EventCard';

/** Héroe "Destacado" del feed (monetización Nivel 2): portada inmersiva con scrim fuerte. */
export function FeaturedCard({ edition: e, width }: { edition: EditionCardRow; width: number }) {
  const theme = useTheme();
  const price = priceSummary(e);
  return (
    <PressableScale
      onPress={() => openEdition(e)}
      scaleTo={0.98}
      style={{ width }}
      accessibilityLabel={`Destacado: ${e.title}, ${formatShortDate(e.starts_at)}, ${e.city ?? ''}`}
    >
      <View style={[styles.frame, { borderColor: withAlpha(theme.colors.tertiary, 0.35) }]}>
        <SportCover sportSlug={e.sport_slug} seed={e.slug} imageUrl={e.cover_image_url} scrim="strong" style={StyleSheet.absoluteFill} />
        <AmbientGlow color={theme.colors.primary} intensity={0.22} cx={0.15} cy={1} bleed={0} />
        <View style={styles.top}>
          <FeaturedBadge />
          <SportBadge slug={e.sport_slug} appearance="glass" />
        </View>
        <View style={styles.bottom}>
          <Text variant="monoSm" color="#FFD075">
            {formatShortDate(e.starts_at).toUpperCase()} · {(e.city ?? '').toUpperCase()}
          </Text>
          <Text variant="headlineMd" color="#F5F6F7" numberOfLines={2}>
            {e.title}
          </Text>
          <View style={styles.row}>
            <CountdownBadge label={getCountdown(e.starts_at).label} appearance="glass" />
            {price ? (
              <Text variant="monoMd" color="#F5F6F7" numberOfLines={1}>
                {price}
              </Text>
            ) : null}
            <View style={{ flex: 1 }} />
            <View style={[styles.cta, { backgroundColor: theme.colors.primary }]}>
              <Text variant="labelMd" color={theme.colors.onPrimary}>Ver ficha</Text>
              <ChevronRight size={14} color={theme.colors.onPrimary} strokeWidth={3} />
            </View>
          </View>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  frame: { height: 220, borderRadius: 20, overflow: 'hidden', borderWidth: 1, justifyContent: 'space-between' },
  top: { flexDirection: 'row', gap: 6, padding: 14 },
  bottom: { padding: 16, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 30, paddingHorizontal: 12, borderRadius: 15 },
});
