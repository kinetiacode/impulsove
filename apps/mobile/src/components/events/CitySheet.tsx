import { BottomSheetBackdrop, BottomSheetModal, BottomSheetView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { FEATURED_CITIES } from '@impulsove/shared';
import { Check, Globe2, MapPin } from 'lucide-react-native';
import { useCallback, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressableScale, Text } from '@/components/ui';
import { syncPushPreferences } from '@/lib/push';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

/** Selector rápido de ciudad activa (header de Explorar). Actualiza también la segmentación push. */
export function CitySheet({ sheetRef }: { sheetRef: RefObject<BottomSheetModal | null> }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs, update } = usePreferences();
  const options = [...FEATURED_CITIES.map((c) => ({ slug: c.slug, name: c.name, hint: c.states.join(' · ') })), { slug: 'all', name: 'Todo el país', hint: 'Venezuela' }];

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.6} />,
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: theme.colors.surfaceElevated, borderRadius: 28 }}
      handleIndicatorStyle={{ backgroundColor: theme.colors.outlineStrong, width: 44 }}
    >
      <BottomSheetView style={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 16, gap: 4 }}>
        <Text variant="headlineMd" style={{ marginBottom: 12 }}>
          ¿Dónde quieres ver eventos?
        </Text>
        {options.map((o) => {
          const active = prefs.city === o.slug;
          const Icon = o.slug === 'all' ? Globe2 : MapPin;
          return (
            <PressableScale
              key={o.slug}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => {
                update({ city: o.slug });
                if (prefs.pushEnabled) syncPushPreferences(true, o.slug === 'all' ? [] : [o.slug], prefs.sports);
                sheetRef.current?.dismiss();
              }}
              style={[styles.row, { backgroundColor: active ? theme.colors.primaryContainer : 'transparent' }]}
            >
              <Icon size={18} color={active ? theme.colors.primary : theme.colors.onSurfaceMuted} strokeWidth={2.25} />
              <View style={{ flex: 1 }}>
                <Text variant="titleMd">{o.name}</Text>
                <Text variant="bodySm" tone="muted">{o.hint}</Text>
              </View>
              {active ? <Check size={18} color={theme.colors.primary} strokeWidth={3} /> : null}
            </PressableScale>
          );
        })}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 14 },
});
