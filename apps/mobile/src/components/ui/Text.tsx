import { typography, type TypographyVariant } from '@impulsove/shared';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { fontFamilyFor, useTheme, type Theme } from '@/theme';

export type TextTone = 'default' | 'muted' | 'primary' | 'secondary' | 'tertiary' | 'onPrimary' | 'error';

export interface TextProps extends RNTextProps {
  variant?: TypographyVariant;
  tone?: TextTone;
  /** Color explícito (p. ej. color de deporte). Tiene prioridad sobre `tone`. */
  color?: string;
  /** Números tabulares (por defecto en variantes mono). */
  tabular?: boolean;
  uppercase?: boolean;
  align?: TextStyle['textAlign'];
}

function toneColor(theme: Theme, tone: TextTone): string {
  const c = theme.colors;
  switch (tone) {
    case 'muted':
      return c.onSurfaceMuted;
    case 'primary':
      return c.primary;
    case 'secondary':
      return c.secondary;
    case 'tertiary':
      return c.tertiary;
    case 'onPrimary':
      return c.onPrimary;
    case 'error':
      return c.error;
    default:
      return c.onBackground;
  }
}

export function Text({
  variant = 'bodyMd',
  tone = 'default',
  color,
  tabular,
  uppercase,
  align,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const t = typography[variant];
  const isMono = t.family === 'mono';
  const upper = uppercase ?? ('uppercase' in t ? t.uppercase : false);
  return (
    <RNText
      maxFontSizeMultiplier={1.4}
      style={[
        {
          fontFamily: fontFamilyFor(t.family, t.weight),
          fontSize: t.size,
          lineHeight: t.lineHeight,
          letterSpacing: t.letterSpacing,
          color: color ?? toneColor(theme, tone),
          textAlign: align,
        },
        upper && { textTransform: 'uppercase' },
        (tabular ?? isMono) && { fontVariant: ['tabular-nums'] },
        style,
      ]}
      {...rest}
    />
  );
}
