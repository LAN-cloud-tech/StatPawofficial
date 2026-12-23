---
name: "SparkyPet"
description: "Warm, reassuring pet care design system built on soft blush surfaces, terracotta-coral actions, and clear, friendly sans-serif typography."
---

## Overview

SparkyPet is a comprehensive pet care companion for mobile and desktop that supports dogs and cats for free alongside any legally owned exotic or custom animal. The visual language balances warmth and clinical trustworthiness: soft cream-blush surfaces reduce anxiety during health or emergency moments, while vibrant terracotta-coral calls to action guide owners to immediate next steps.

The system follows a **Soft Modern** aesthetic—generous corner radii, subtle tonal layering, and calm whitespace—keeping daily feeding, researched nutrition guides, and SparkyAI assistance approachable for every pet parent.

## Colors

The palette pairs a warm terracotta-coral primary (`#A63511` / `#C74D28`) with soft rose-cream surfaces (`#FFF8F6` and `#FFF1ED`) inspired by the SparkyPet mobile home screen. A cool teal tertiary (`#006576`) anchors SparkyAI intelligence and researched nutrition badges, while semantic status colors communicate health, feeding completion, and emergency triage states clearly.

```yaml
colors:
  success: "#1F7A4C"
  on-success: "#FFFFFF"
  warning: "#8A4F00"
  on-warning: "#FFFFFF"
  premium: "#6E3EC7"
  on-premium: "#FFFFFF"
  light:
    primary: "#A83B18"
    on-primary: "#FFFFFF"
    primary-container: "#C74D28"
    on-primary-container: "#FFFBFF"
    secondary: "#8C4D3B"
    on-secondary: "#FFFFFF"
    secondary-container: "#FEAD96"
    on-secondary-container: "#793E2D"
    tertiary: "#2F5E5B"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#437874"
    on-tertiary-container: "#F6FAF9"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF6F1"
    on-background: "#2A231E"
    surface: "#FAF6F1"
    surface-dim: "#E8DFD5"
    surface-bright: "#FAF6F1"
    surface-container-lowest: "#FDFBF8"
    surface-container-low: "#F4EDE5"
    surface-container: "#ECE2D7"
    surface-container-high: "#E4D8CC"
    surface-container-highest: "#DDD0C2"
    on-surface: "#2A231E"
    surface-variant: "#EFE6DC"
    on-surface-variant: "#63574E"
    outline: "#87796E"
    outline-variant: "#E2D6C8"
    inverse-surface: "#3B312A"
    inverse-on-surface: "#FAF6F1"
    inverse-primary: "#FFB5A0"
  dark:
    primary: "#FFB5A0"
    on-primary: "#5F1500"
    primary-container: "#ED6740"
    on-primary-container: "#4D0F00"
    secondary: "#FFB5A0"
    on-secondary: "#532112"
    secondary-container: "#723928"
    on-secondary-container: "#F4A58E"
    tertiary: "#63D5EF"
    on-tertiary: "#00363F"
    tertiary-container: "#0F9EB7"
    on-tertiary-container: "#002B33"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#1C110D"
    on-background: "#F5DDD7"
    surface: "#1C110D"
    surface-dim: "#1C110D"
    surface-bright: "#453632"
    surface-container-lowest: "#160C09"
    surface-container-low: "#251915"
    surface-container: "#291D19"
    surface-container-high: "#342723"
    surface-container-highest: "#40312E"
    on-surface: "#F5DDD7"
    surface-variant: "#58413B"
    on-surface-variant: "#E0BFB7"
    outline: "#A78A83"
    outline-variant: "#58413B"
    inverse-surface: "#F5DDD7"
    inverse-on-surface: "#3B2D29"
    inverse-primary: "#A93713"
```

## Typography

**Alatsi** brings approachable geometric warmth to headings and empty-state titles, while **Instrument Sans** delivers crisp legibility for care schedules, nutrition tables, and SparkyAI conversations. **Red Hat Mono** formats weights, dosages, and temperature/humidity metrics with tabular precision.

```yaml
typography:
  display-lg:
    fontFamily: "Alatsi"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alatsi"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alatsi"
    fontSize: 34px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Alatsi"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Alatsi"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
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
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile views use a single-column fluid layout (`16px` page padding) with a persistent 4-tab bottom navigation bar (`Home`, `Pets`, `Nutrition`, `More`). Desktop views expand into a persistent left navigation rail (`240px`) paired with a max-width `1200px` fluid grid (`24px` gutters) so care dashboards, nutrition tables, and SparkyAI sit side by side without crowding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** and **hairline warm borders** rather than heavy drop shadows. The base canvas sits on `surface` (`#FFF8F6`), quick-action cards sit on `surface-container-low` (`#FFF1ED`) with subtle `outline-variant` borders, and elevated primary cards use `surface-container-lowest` (`#FFFFFF`) with a soft `0 4px 16px` warm shadow.

## Shapes

Rounded, friendly geometry softens every interaction. Action buttons and status chips use full pill radii (`9999px`), while quick-action cards and pet profile containers use generous `16px`–`24px` corners.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel gentle and responsive. Button presses and tab switches settle in `120ms`, while SparkyAI responses and sheet overlays ease in smoothly over `220ms`. Nothing loops purely for decoration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, knowledgeable, and reassuring—never alarmist or overly clinical. Example: *"Ready for Barnaby's evening meal"* rather than *"Task pending."*
- **Capitalisation:** Sentence case for headings, descriptions, and form labels; title case for navigation tabs and quick-action card titles (`Emergency Help`, `Ask Sparky`).
- **Action labels:** Clear verb phrases (`Add Your First Pet`, `Unlock Exotic Care — $5/mo`, `Save Custom Animal`, `Ask SparkyAI`).
- **Numbers & units:** Always include explicit units (`1.4 cups`, `95°F basking`, `18.5 lbs`) with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
