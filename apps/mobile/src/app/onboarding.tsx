import { FEATURED_CITIES, groupedSports, type SportSlug } from '@rutave/shared';
import { router } from 'expo-router';
import { ArrowRight, BellRing, Check, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AmbientGlow, Button, Chip, PressableScale, sportIcon, Surface, Text, withAlpha } from '@/components/ui';
import { enablePush } from '@/lib/push';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

/**
 * Onboarding sin cuenta: ciudad + deportes favoritos + permiso de push explicado antes
 * de que aparezca el diálogo del sistema. Todo queda en el teléfono.
 */
export default function OnboardingScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs, update } = usePreferences();
  const [city, setCity] = useState(prefs.city === 'all' ? 'caracas' : prefs.city);
  const [sports, setSports] = useState<SportSlug[]>(prefs.sports);
  const [wantsPush, setWantsPush] = useState(true);
  const [busy, setBusy] = useState(false);

  const toggleSport = (slug: SportSlug) =>
    setSports((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));

  async function finish() {
    setBusy(true);
    const cities = city === 'all' ? [] : [city];
    let pushEnabled = false;
    if (wantsPush) pushEnabled = (await enablePush(cities, sports)) === 'enabled';
    update({ onboarded: true, city, sports, pushEnabled });
    router.replace('/');
  }

  function skip() {
    update({ onboarded: true, city: 'all', sports: [], pushEnabled: false });
    router.replace('/');
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 160, paddingHorizontal: 20, gap: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(400)}>
          <AmbientGlow cy={0.2} intensity={0.2} />
          <View style={styles.brandRow}>
            <Text variant="titleMd">
              Ruta<Text variant="titleMd" tone="primary">VE</Text>
            </Text>
            <Text variant="monoSm" tone="muted">by Kinetia</Text>
          </View>
          <Text variant="displayMd" style={{ marginTop: 20 }}>
            Todo el deporte de <Text variant="displayMd" tone="primary">Venezuela</Text> en tu bolsillo
          </Text>
          <Text variant="bodyLg" tone="muted" style={{ marginTop: 8 }}>
            Carreras, partidos, torneos y grupos gratis. Elige tu ciudad y tus deportes para avisarte de lo que viene. Sin crear cuenta.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(400)} style={{ gap: 12 }}>
          <View style={styles.sectionTitle}>
            <Text variant="monoSm" tone="primary">01 —</Text>
            <Text variant="headlineSm">Tu ciudad</Text>
          </View>
          <View style={styles.wrap}>
            {FEATURED_CITIES.map((c) => (
              <Chip key={c.slug} label={c.name} icon={MapPin} selected={city === c.slug} onPress={() => setCity(c.slug)} />
            ))}
            <Chip label="Todo el país" selected={city === 'all'} onPress={() => setCity('all')} />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(400)} style={{ gap: 12 }}>
          <View style={styles.sectionTitle}>
            <Text variant="monoSm" tone="primary">02 —</Text>
            <Text variant="headlineSm">Tus deportes</Text>
            <Text variant="bodySm" tone="muted">Elige varios. Si no eliges, verás todos</Text>
          </View>
          {groupedSports().map((group) => (
            <View key={group.category} style={{ gap: 8 }}>
              <Text variant="labelSm" tone="muted">{group.label}</Text>
              <View style={styles.grid}>
                {group.sports.map((s) => {
                  const Icon = sportIcon(s.slug);
                  const selected = sports.includes(s.slug);
                  return (
                    <PressableScale
                      key={s.slug}
                      onPress={() => toggleSport(s.slug)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={s.name}
                      style={[
                        styles.tile,
                        {
                          backgroundColor: selected ? withAlpha(s.color, 0.14) : theme.colors.surface,
                          borderColor: selected ? s.color : theme.colors.hairline,
                        },
                      ]}
                    >
                      <View style={[styles.tileIcon, { backgroundColor: selected ? s.color : withAlpha(s.color, 0.14) }]}>
                        <Icon size={20} color={selected ? s.onColor : s.color} strokeWidth={2.25} />
                      </View>
                      <Text variant="labelLg" numberOfLines={2} style={{ flex: 1 }}>
                        {s.slug === 'run-clubs' ? 'Run Clubs gratis' : s.name}
                      </Text>
                      {selected ? <Check size={16} color={s.color} strokeWidth={3} /> : null}
                    </PressableScale>
                  );
                })}
              </View>
            </View>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(240).duration(400)}>
          <Surface style={styles.pushCard} accentBorder={wantsPush ? withAlpha(theme.colors.primary, 0.4) : undefined}>
            <View style={[styles.pushIcon, { backgroundColor: theme.colors.primaryContainer }]}>
              <BellRing size={20} color={theme.colors.primary} strokeWidth={2.25} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="titleMd">Avísame de lo que viene</Text>
              <Text variant="bodySm" tone="muted">
                Solo de tu ciudad y deportes: aperturas de inscripción, partidos y recordatorios. Puedes cambiarlo en Ajustes.
              </Text>
            </View>
            <Switch
              value={wantsPush}
              onValueChange={setWantsPush}
              trackColor={{ true: theme.colors.primary, false: theme.colors.outlineStrong }}
              thumbColor="#F5F6F7"
              accessibilityLabel="Activar notificaciones"
            />
          </Surface>
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16, backgroundColor: theme.colors.background, borderColor: theme.colors.outline }]}>
        <Button
          label="Empezar a explorar"
          trailingIcon={ArrowRight}
          onPress={finish}
          loading={busy}
          fullWidth
        />
        <PressableScale onPress={skip} haptic={false} style={{ alignSelf: 'center', padding: 8 }} accessibilityRole="button">
          <Text variant="labelMd" tone="muted">Omitir por ahora</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  sectionTitle: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 64,
  },
  tileIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pushCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  pushIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, gap: 4, borderTopWidth: StyleSheet.hairlineWidth },
});
