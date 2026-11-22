---
name: "RutaVE — Paleta Naranja & Lima Deportivo"
description: "Variante deportiva en naranja (#FF5A1F) y lima (#C8F135) sobre fondo #0D0F12 y tarjetas #171A1F según la paleta de referencia."
---

## Overview

Variante alternativa de **RutaVE by Kinetia** basada en la paleta deportiva de alto impacto: naranja eléctrico (`#FF5A1F`) como primario y lima (`#C8F135`) como acento para Run Clubs, sobre fondo carbón (`#0D0F12`) y tarjetas grafito (`#171A1F`).

## Colors

- **Primary (Naranja `#FF5A1F`):** Energía, Running, CTAs de inscripción, filtros activos y cuentas regresivas inmediatas, con texto oscuro (`#0D0F12`) encima.
- **Secondary (Lima `#C8F135`):** Run Clubs gratuitos y etiquetas `GRATIS`.
- **Tertiary / Alerta (`#FFB020`):** Etiquetas `DESTACADO` y avisos.
- **Deportes:** Running `#FF5A1F`, Trail `#3DBE6A`, Ciclismo `#FFC21A`, Natación `#2DD4BF`, Triatlón `#FF7A90`, Hyrox `#EF4444`, Run Clubs `#C8F135`.

```yaml
colors:
  background: "#0D0F12"
  on-background: "#F5F6F7"
  surface: "#171A1F"
  on-surface: "#F5F6F7"
  surface-elevated: "#20242B"
  on-surface-elevated: "#F5F6F7"
  surface-lowest: "#08090B"
  on-surface-lowest: "#F5F6F7"
  on-surface-muted: "#A3ABB6"
  outline: "#2C323B"
  outline-strong: "#3D4552"
  primary: "#FF5A1F"
  on-primary: "#0D0F12"
  primary-container: "#2A1208"
  on-primary-container: "#FF8559"
  secondary: "#C8F135"
  on-secondary: "#0D0F12"
  secondary-container: "#212B06"
  on-secondary-container: "#D9F76E"
  tertiary: "#FFB020"
  on-tertiary: "#0D0F12"
  tertiary-container: "#2E1F05"
  on-tertiary-container: "#FFD075"
  whatsapp: "#25D366"
  on-whatsapp: "#0D0F12"
  error: "#FF4D4F"
  on-error: "#0D0F12"
  scrim: "#0D0F12"
```

## Typography

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 48px
    fontWeight: 800
    lineHeight: 54px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.4px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.6px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Superficies oscuras en carbón cálido (`#161215`) delimitadas por bordes sutiles de 1px (`#2D2228`) sobre fondo `#09090B`.

## Shapes

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Misma voz directa y motivadora de RutaVE by Kinetia, con números tabulares y etiquetas compactas en mayúsculas.
