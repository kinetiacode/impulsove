/**
 * Impulso VE design tokens — fuente única para mobile (StyleSheet/NativeWind) y web (Tailwind).
 * Basado en `design/stitch/rutave_paleta_rojo_deportivo.md` (Naranja & Lima deportivo).
 * El modo oscuro es la experiencia principal; `light` existe para el selector de Ajustes.
 */

export const palette = {
  orange500: '#FF5A1F',
  orange300: '#FF8559',
  orange950: '#2A1208',
  lime400: '#C8F135',
  lime200: '#D9F76E',
  lime950: '#212B06',
  amber400: '#FFB020',
  amber200: '#FFD075',
  amber950: '#2E1F05',
  ink950: '#08090B',
  ink900: '#0D0F12',
  ink850: '#171A1F',
  ink800: '#20242B',
  ink700: '#2C323B',
  ink600: '#3D4552',
  ink300: '#A3ABB6',
  ink50: '#F5F6F7',
  white: '#FFFFFF',
  whatsapp: '#25D366',
  red400: '#FF4D4F',
} as const;

export interface ThemeColors {
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceElevated: string;
  surfaceLowest: string;
  onSurfaceMuted: string;
  outline: string;
  outlineStrong: string;
  /** Borde translúcido para tarjetas sobre cualquier fondo. */
  hairline: string;
  /** Brillo interior superior de tarjetas (inner highlight). */
  highlight: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  whatsapp: string;
  onWhatsapp: string;
  error: string;
  onError: string;
  scrim: string;
  /** Fondo de vidrio (glass) para headers y tab bar. */
  glass: string;
  /** Glow ambiental del primario. */
  glow: string;
}

export const darkTheme: ThemeColors = {
  background: palette.ink900,
  onBackground: palette.ink50,
  surface: palette.ink850,
  onSurface: palette.ink50,
  surfaceElevated: palette.ink800,
  surfaceLowest: palette.ink950,
  onSurfaceMuted: palette.ink300,
  outline: palette.ink700,
  outlineStrong: palette.ink600,
  hairline: 'rgba(255,255,255,0.07)',
  highlight: 'rgba(255,255,255,0.06)',
  primary: palette.orange500,
  onPrimary: palette.ink900,
  primaryContainer: palette.orange950,
  onPrimaryContainer: palette.orange300,
  secondary: palette.lime400,
  onSecondary: palette.ink900,
  secondaryContainer: palette.lime950,
  onSecondaryContainer: palette.lime200,
  tertiary: palette.amber400,
  onTertiary: palette.ink900,
  tertiaryContainer: palette.amber950,
  onTertiaryContainer: palette.amber200,
  whatsapp: palette.whatsapp,
  onWhatsapp: palette.ink900,
  error: palette.red400,
  onError: palette.ink900,
  scrim: palette.ink900,
  glass: 'rgba(13,15,18,0.72)',
  glow: 'rgba(255,90,31,0.14)',
};

export const lightTheme: ThemeColors = {
  background: '#F6F5F3',
  onBackground: '#111317',
  surface: '#FFFFFF',
  onSurface: '#111317',
  surfaceElevated: '#EFEDEA',
  surfaceLowest: '#E7E4E0',
  onSurfaceMuted: '#5B636E',
  outline: '#E0DCD6',
  outlineStrong: '#C7C1B9',
  hairline: 'rgba(17,19,23,0.08)',
  highlight: 'rgba(255,255,255,0.7)',
  primary: '#F04E12',
  onPrimary: palette.white,
  primaryContainer: '#FFE6DB',
  onPrimaryContainer: '#9A2E06',
  secondary: '#7FA300',
  onSecondary: palette.white,
  secondaryContainer: '#EEF9C8',
  onSecondaryContainer: '#3F5200',
  tertiary: '#C98200',
  onTertiary: palette.white,
  tertiaryContainer: '#FFF1D6',
  onTertiaryContainer: '#6B4500',
  whatsapp: '#1EBE5B',
  onWhatsapp: palette.white,
  error: '#D92D20',
  onError: palette.white,
  scrim: '#111317',
  glass: 'rgba(246,245,243,0.78)',
  glow: 'rgba(240,78,18,0.10)',
};

export type ThemeName = 'dark' | 'light';
export const themes: Record<ThemeName, ThemeColors> = { dark: darkTheme, light: lightTheme };

export const fontFamilies = {
  display: 'Plus Jakarta Sans',
  body: 'Instrument Sans',
  mono: 'Red Hat Mono',
} as const;

export interface TypeStyle {
  family: keyof typeof fontFamilies;
  size: number;
  weight: 400 | 500 | 600 | 700 | 800;
  lineHeight: number;
  letterSpacing: number;
  uppercase?: boolean;
}

export const typography = {
  displayLg: { family: 'display', size: 48, weight: 800, lineHeight: 54, letterSpacing: -1 },
  displayMd: { family: 'display', size: 32, weight: 800, lineHeight: 38, letterSpacing: -0.5 },
  headlineLg: { family: 'display', size: 28, weight: 800, lineHeight: 34, letterSpacing: -0.5 },
  headlineMd: { family: 'display', size: 22, weight: 700, lineHeight: 28, letterSpacing: -0.25 },
  headlineSm: { family: 'display', size: 18, weight: 700, lineHeight: 24, letterSpacing: -0.15 },
  titleMd: { family: 'display', size: 16, weight: 700, lineHeight: 22, letterSpacing: 0 },
  bodyLg: { family: 'body', size: 16, weight: 400, lineHeight: 24, letterSpacing: 0 },
  bodyMd: { family: 'body', size: 14, weight: 400, lineHeight: 20, letterSpacing: 0 },
  bodySm: { family: 'body', size: 12, weight: 500, lineHeight: 18, letterSpacing: 0 },
  labelLg: { family: 'display', size: 14, weight: 700, lineHeight: 18, letterSpacing: 0.1 },
  labelMd: { family: 'display', size: 12, weight: 700, lineHeight: 16, letterSpacing: 0.4 },
  labelSm: { family: 'display', size: 11, weight: 700, lineHeight: 14, letterSpacing: 0.6, uppercase: true },
  monoLg: { family: 'mono', size: 28, weight: 600, lineHeight: 32, letterSpacing: -0.5 },
  monoMd: { family: 'mono', size: 14, weight: 500, lineHeight: 18, letterSpacing: 0 },
  monoSm: { family: 'mono', size: 12, weight: 500, lineHeight: 16, letterSpacing: 0 },
} as const satisfies Record<string, TypeStyle>;

export type TypographyVariant = keyof typeof typography;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  section: 32,
  page: 16,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

/** Duraciones en ms y curvas cubic-bezier (para web) / springs (para Reanimated). */
export const motion = {
  stateChange: { duration: 100, easing: [0, 0, 0.58, 1] as const },
  surfaceEnter: { duration: 250, easing: [0.2, 0, 0, 1] as const },
  surfaceExit: { duration: 150, easing: [0.3, 0, 1, 1] as const },
  spring: {
    press: { damping: 18, stiffness: 320, mass: 0.6 },
    gentle: { damping: 20, stiffness: 180, mass: 1 },
  },
  pressScale: 0.97,
} as const;
