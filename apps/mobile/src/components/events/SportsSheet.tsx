import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { type SportSlug } from '@rutave/shared';
import { useCallback, useState, type RefObject } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Text } from '@/components/ui';
import { SportPicker } from './SportPicker';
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
      snapPoints={['85%']}
      enableDynamicSizing={false}
      onChange={(i) => i === 0 && setLocal(prefs.sports)}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: theme.colors.surfaceElevated, borderRadius: 28 }}
      handleIndicatorStyle={{ backgroundColor: theme.colors.outlineStrong, width: 44 }}
    >
      <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 16, gap: 16 }}>
        <View style={{ gap: 4 }}>
          <Text variant="headlineMd">Mis deportes</Text>
          <Text variant="bodyMd" tone="muted">Te avisaremos solo de estos deportes. Si no eliges ninguno, de todos.</Text>
        </View>
        <SportPicker size="md" selected={local} onToggle={(slug) => setLocal((prev) => (prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]))} />
        <Button
          label="Guardar"
          fullWidth
          onPress={() => {
            update({ sports: local });
            if (prefs.pushEnabled) syncPushPreferences(true, cities, local);
            sheetRef.current?.dismiss();
          }}
        />
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
