import { getSport, VENEZUELA_CENTER, type EditionCardRow } from '@impulsove/shared';
import { forwardRef, useImperativeHandle } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from '@/components/ui';
import type { EventsMapHandle } from './EventsMap';

/**
 * Vista previa web (solo desarrollo): react-native-maps no existe en web. Proyecta los pines
 * sobre una retícula de Venezuela para poder revisar la UI del mapa en el navegador.
 */
export const EventsMap = forwardRef<
  EventsMapHandle,
  { editions: EditionCardRow[]; selectedId: string | null; onSelect: (id: string | null) => void; bottomInset: number }
>(function EventsMapWeb({ editions, selectedId, onSelect }, ref) {
  useImperativeHandle(ref, () => ({ focus: () => undefined }));
  const minLng = VENEZUELA_CENTER.lng - 6.5;
  const maxLng = VENEZUELA_CENTER.lng + 6.5;
  const minLat = VENEZUELA_CENTER.lat - 4;
  const maxLat = VENEZUELA_CENTER.lat + 4.5;
  return (
    <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: '#121418' }]} onPress={() => onSelect(null)}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={i} d={`M0 ${i * 9} L100 ${i * 9 + 6}`} stroke="#20242B" strokeWidth={0.3} />
        ))}
        <Circle cx={50} cy={40} r={30} fill="#FF5A1F" fillOpacity={0.04} />
      </Svg>
      {editions.map((e) => {
        const x = ((e.lng! - minLng) / (maxLng - minLng)) * 100;
        const y = (1 - (e.lat! - minLat) / (maxLat - minLat)) * 100;
        const selected = e.id === selectedId;
        return (
          <Pressable
            key={e.id}
            onPress={(ev) => {
              ev.stopPropagation();
              onSelect(e.id);
            }}
            style={[styles.pin, { left: `${x}%`, top: `${y}%`, backgroundColor: getSport(e.sport_slug).color, transform: [{ scale: selected ? 1.3 : 1 }], borderColor: selected ? '#F5F6F7' : '#0D0F12' }]}
            accessibilityLabel={e.title}
          />
        );
      })}
      <View style={styles.note} pointerEvents="none">
        <Text variant="monoSm" tone="muted">Vista previa web · el mapa real es nativo</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  pin: { position: 'absolute', width: 20, height: 20, marginLeft: -10, marginTop: -10, borderRadius: 10, borderWidth: 3 },
  note: { position: 'absolute', top: 140, alignSelf: 'center' },
});
