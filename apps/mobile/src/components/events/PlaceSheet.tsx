import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { Check, Globe2, MapPin, type LucideIcon } from 'lucide-react-native';
import { useCallback, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, PressableScale, Text } from '@/components/ui';
import { useStateCounts } from '@/data';
import { syncPushPreferences } from '@/lib/push';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

/**
 * Dónde ver eventos: todo el país o varios estados a la vez. Solo se ofrecen estados con eventos
 * (más los ya elegidos), así nunca lleva a una lista vacía. Afecta Explorar, Mapa, Run Clubs y alertas.
 */
export function PlaceSheet({ sheetRef }: { sheetRef: RefObject<BottomSheetModal | null> }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs, update } = usePreferences();
  const counts = useStateCounts();

  const options = [...(counts.data ?? [])];
  for (const s of prefs.states) if (!options.some((o) => o.state === s)) options.push({ state: s, count: 0 });

  const toggle = (state: string) =>
    update({ states: prefs.states.includes(state) ? prefs.states.filter((s) => s !== state) : [...prefs.states, state] });

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.6} />,
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={['75%']}
      enableDynamicSizing={false}
      onDismiss={() => {
        if (prefs.pushEnabled) syncPushPreferences(true, prefs.states, prefs.sports);
      }}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: theme.colors.surfaceElevated, borderRadius: 28 }}
      handleIndicatorStyle={{ backgroundColor: theme.colors.outlineStrong, width: 44 }}
    >
      <View style={{ paddingHorizontal: 20, paddingBottom: 12, gap: 4 }}>
        <Text variant="headlineMd">¿Dónde quieres ver eventos?</Text>
        <Text variant="bodySm" tone="muted">Puedes elegir varios estados.</Text>
      </View>
      <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, gap: 4 }}>
        <PlaceRow icon={Globe2} name="Todo el país" hint="Venezuela" active={prefs.states.length === 0} onPress={() => update({ states: [] })} />
        {options.map((o) => (
          <PlaceRow
            key={o.state}
            icon={MapPin}
            name={o.state}
            hint={o.count === 1 ? '1 evento' : `${o.count} eventos`}
            active={prefs.states.includes(o.state)}
            onPress={() => toggle(o.state)}
          />
        ))}
      </BottomSheetScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: insets.bottom + 12 }}>
        <Button label="Listo" fullWidth onPress={() => sheetRef.current?.dismiss()} />
      </View>
    </BottomSheetModal>
  );
}

function PlaceRow({ icon: Icon, name, hint, active, onPress }: { icon: LucideIcon; name: string; hint: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked: active }}
      onPress={onPress}
      style={[styles.row, { backgroundColor: active ? theme.colors.primaryContainer : 'transparent' }]}
    >
      <Icon size={18} color={active ? theme.colors.primary : theme.colors.onSurfaceMuted} strokeWidth={2.25} />
      <View style={{ flex: 1 }}>
        <Text variant="titleMd">{name}</Text>
        <Text variant="bodySm" tone="muted">{hint}</Text>
      </View>
      {active ? <Check size={18} color={theme.colors.primary} strokeWidth={3} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 14 },
});
