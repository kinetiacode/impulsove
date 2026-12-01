import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { RedHatMono_400Regular } from '@expo-google-fonts/red-hat-mono/400Regular';
import { RedHatMono_500Medium } from '@expo-google-fonts/red-hat-mono/500Medium';
import { RedHatMono_600SemiBold } from '@expo-google-fonts/red-hat-mono/600SemiBold';
import { RedHatMono_700Bold } from '@expo-google-fonts/red-hat-mono/700Bold';
import type { TypeStyle } from '@impulsove/shared';

/** Solo los pesos que usa el design system (menos peso de bundle en gama baja). */
export const fontAssets = {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
  RedHatMono_400Regular,
  RedHatMono_500Medium,
  RedHatMono_600SemiBold,
  RedHatMono_700Bold,
};

type FontName = keyof typeof fontAssets;

const FAMILY_BY_WEIGHT: Record<TypeStyle['family'], Record<TypeStyle['weight'], FontName>> = {
  display: {
    400: 'PlusJakartaSans_500Medium',
    500: 'PlusJakartaSans_500Medium',
    600: 'PlusJakartaSans_600SemiBold',
    700: 'PlusJakartaSans_700Bold',
    800: 'PlusJakartaSans_800ExtraBold',
  },
  body: {
    400: 'InstrumentSans_400Regular',
    500: 'InstrumentSans_500Medium',
    600: 'InstrumentSans_600SemiBold',
    700: 'InstrumentSans_700Bold',
    800: 'InstrumentSans_700Bold',
  },
  mono: {
    400: 'RedHatMono_400Regular',
    500: 'RedHatMono_500Medium',
    600: 'RedHatMono_600SemiBold',
    700: 'RedHatMono_700Bold',
    800: 'RedHatMono_700Bold',
  },
};

/**
 * Cada peso es una familia distinta: en Android `fontWeight` con fuentes custom
 * rompe el render, así que resolvemos el nombre exacto y nunca pasamos fontWeight.
 */
export function fontFamilyFor(family: TypeStyle['family'], weight: TypeStyle['weight']): FontName {
  return FAMILY_BY_WEIGHT[family][weight];
}
