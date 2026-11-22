import type { MapStyleElement } from 'react-native-maps';

/** Estilo oscuro de Google Maps alineado con la paleta (#0D0F12 / #171A1F / #2C323B). */
export const darkMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#121418' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7D8590' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0D0F12' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2C323B' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#A3ABB6' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#142019' }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#20242B' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#171A1F' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2C323B' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#6B7380' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#08090B' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3D4552' }] },
];
