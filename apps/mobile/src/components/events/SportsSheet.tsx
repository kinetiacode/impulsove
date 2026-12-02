import { BottomSheetBackdrop, BottomSheetModal, BottomSheetView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { SPORT_LIST, type SportSlug } from '@impulsove/shared';
import { useCallback, useState, type RefObject } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chip, sportIcon, Text } from '@/components/ui';
import { syncPushPreferences } from '@/lib/push';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

/** Editar deportes favoritos (segmentación de alertas push). */
export function SportsSheet({ sheetRef }: { sheetRef: RefObject<BottomSheetModal | null> }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs, update, cities } = usePreferences();
  const [local, setLocal] = useState<SportSlug[]>(prefs.sports);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.6} />,
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      onChange={(i) => i === 0 && setLocal(prefs.sports)}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: theme.colors.surfaceElevated, borderRadius: 28 }}
      handleIndicatorStyle={{ backgroundColor: theme.colors.outlineStrong, width: 44 }}
    >
      <BottomSheetView style={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 16, gap: 16 }}>
        <View style={{ gap: 4 }}>
          <Text variant="headlineMd">Mis deportes</Text>
          <Text variant="bodyMd" tone="muted">Te avisaremos solo de estos deportes.</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SPORT_LIST.map((s) => (
            <Chip
              key={s.slug}
              label={s.name}
              icon={sportIcon(s.slug)}
              accent={s.color}
              onAccent={s.onColor}
              selected={local.includes(s.slug)}
              onPress={() => setLocal((prev) => (prev.includes(s.slug) ? prev.filter((x) => x !== s.slug) : [...prev, s.slug]))}
            />
          ))}
        </View>
        <Button
          label="Guardar"
          fullWidth
          disabled={local.length === 0}
          onPress={() => {
            update({ sports: local });
            if (prefs.pushEnabled) syncPushPreferences(true, cities, local);
            sheetRef.current?.dismiss();
          }}
        />
      </BottomSheetView>
    </BottomSheetModal>
  );
}
