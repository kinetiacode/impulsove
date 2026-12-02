import type { VenezuelaState } from './geo';

/**
 * Principales ciudades y poblaciones por estado, para los formularios. No es exhaustiva: la interfaz
 * debe ofrecer siempre escribir otra ciudad.
 */
export const CITIES_BY_STATE: Record<VenezuelaState, readonly string[]> = {
  Amazonas: ['Puerto Ayacucho', 'San Fernando de Atabapo'],
  Anzoátegui: ['Anaco', 'Barcelona', 'El Tigre', 'Guanta', 'Lechería', 'Puerto La Cruz', 'Puerto Píritu'],
  Apure: ['Achaguas', 'Biruaca', 'Guasdualito', 'San Fernando de Apure'],
  Aragua: ['Cagua', 'Choroní', 'La Victoria', 'Maracay', 'Turmero', 'Villa de Cura'],
  Barinas: ['Barinas', 'Barinitas', 'Socopó'],
  Bolívar: ['Ciudad Bolívar', 'Puerto Ordaz', 'San Félix', 'Santa Elena de Uairén', 'Upata'],
  Carabobo: ['Guacara', 'Morón', 'Naguanagua', 'Puerto Cabello', 'San Diego', 'Valencia'],
  Cojedes: ['San Carlos', 'Tinaquillo'],
  'Delta Amacuro': ['Tucupita'],
  'Distrito Capital': ['Caracas'],
  Falcón: ['Chichiriviche', 'Coro', 'La Vela de Coro', 'Punto Fijo', 'Tucacas'],
  Guárico: ['Calabozo', 'San Juan de los Morros', 'Valle de la Pascua', 'Zaraza'],
  'La Guaira': ['Caraballeda', 'Catia La Mar', 'La Guaira', 'Macuto', 'Maiquetía', 'Naiguatá'],
  Lara: ['Barquisimeto', 'Cabudare', 'Carora', 'El Tocuyo', 'Quíbor'],
  Mérida: ['Ejido', 'El Vigía', 'Mérida', 'Mucuchíes', 'Tovar'],
  Miranda: ['Caracas', 'Charallave', 'Guarenas', 'Guatire', 'Higuerote', 'Los Teques', 'Ocumare del Tuy', 'San Antonio de los Altos'],
  Monagas: ['Caripe', 'Maturín', 'Punta de Mata'],
  'Nueva Esparta': ['El Yaque', 'Juan Griego', 'La Asunción', 'Pampatar', 'Porlamar'],
  Portuguesa: ['Acarigua', 'Araure', 'Guanare'],
  Sucre: ['Carúpano', 'Cumaná', 'Güiria'],
  Táchira: ['La Grita', 'Rubio', 'San Antonio del Táchira', 'San Cristóbal', 'Táriba'],
  Trujillo: ['Boconó', 'Trujillo', 'Valera'],
  Yaracuy: ['Chivacoa', 'Nirgua', 'San Felipe', 'Yaritagua'],
  Zulia: ['Cabimas', 'Ciudad Ojeda', 'Maracaibo', 'San Francisco', 'Santa Bárbara del Zulia'],
};
