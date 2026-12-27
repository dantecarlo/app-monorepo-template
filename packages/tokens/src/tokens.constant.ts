// The one source of every design-token value, light and dark: stack-agnostic
// plain TS objects, with no framework imports.
//
// scripts/generate.mjs writes every token output from this file alone:
// theme.css (the web theme), tailwind-preset.cjs (the NativeWind preset) and
// src/themeVars.constant.ts (the mobile theme variables). React Native styles
// import it directly. Change a value here, then run
// `pnpm --filter @app/tokens generate`; `pnpm verify:theme-sync` fails while an
// output differs from its regeneration.

import type { ThemeEnumType } from '#src/tokens.type'

// ---------------------------------------------------------------------------
// Theme identity
// ---------------------------------------------------------------------------

export const THEME = {
  DARK: 'dark',
  LIGHT: 'light'
} as const

export const DEFAULT_THEME: ThemeEnumType = THEME.DARK

// ---------------------------------------------------------------------------
// Shared colours — theme-invariant: the brand accent ramp and the cool glow,
// one value spread into both themes. The web theme writes each once, as a
// literal; every other colour is themed and flips with [data-theme].
// ---------------------------------------------------------------------------

export const SHARED_COLORS = {
  accent: '#FF6A1A',
  accentInk: '#2A1402',
  accentLight: '#FF8A3D',
  accentTint: 'rgba(255,106,26,0.16)',
  coolGlow: '#5B6CFF'
} as const

// ---------------------------------------------------------------------------
// Semantic color themes — identical key shape across dark + light.
// `glass.fill` / `glass.stroke` are the surface recipe consumed by the
// .glass-card web utility and the mobile GlassCard overlay/blur.
// ---------------------------------------------------------------------------

const DARK_COLORS = {
  ...SHARED_COLORS,
  accentSurface: '#241A12',
  // Foreground variant of the brand accent for small TEXT (links, captions,
  // active nav, ghost-button labels) — distinct from the brand `accent` fill
  // so text-on-surface reaches WCAG AA >=4.5:1 without altering button fills.
  accentText: '#FF8A3D',
  bg: {
    base: '#0A0B0D',
    raised: '#101216'
  },
  danger: '#EF4444',
  // Foreground variant of `danger` for text on danger-tint surfaces (AA).
  dangerText: '#F36A6A',
  dangerTint: 'rgba(239,68,68,0.16)',
  divider: 'rgba(255,255,255,0.06)',
  glass: {
    fill: 'rgba(24,27,34,0.42)',
    stroke: 'rgba(255,255,255,0.10)'
  },
  knob: {
    off: '#80828B',
    on: '#FFFFFF'
  },
  neutralTint: 'rgba(255,255,255,0.08)',
  scrim: 'rgba(0,0,0,0.60)',
  success: '#34C759',
  // Foreground variant of `success` for text on success-tint surfaces (AA).
  successText: '#3DD168',
  successTint: 'rgba(52,199,89,0.16)',
  text: {
    disabled: 'rgba(255,255,255,0.25)',
    primary: '#F7F8FA',
    secondary: 'rgba(255,255,255,0.55)',
    tertiary: '#9A9CA6'
  },
  warning: '#E0A011',
  // Edge of a warning surface: the warning color at 30% (offline banner).
  warningStroke: 'rgba(224,160,17,0.30)',
  // Foreground variant of `warning` for text on warning-tint surfaces (AA).
  warningText: '#EBB13A',
  warningTint: 'rgba(224,160,17,0.16)'
} as const

const LIGHT_COLORS = {
  ...SHARED_COLORS,
  accentSurface: '#FFF1E6',
  // Foreground variant of the brand accent for small TEXT (links, captions,
  // active nav, ghost-button labels) — distinct from the brand `accent` fill
  // so text-on-surface reaches WCAG AA >=4.5:1 without altering button fills.
  accentText: '#A23209',
  bg: {
    base: '#F4F5F7',
    raised: '#FFFFFF'
  },
  danger: '#DC2626',
  // Foreground variant of `danger` for text on danger-tint surfaces (AA).
  dangerText: '#BE1B1B',
  dangerTint: 'rgba(220,38,38,0.12)',
  divider: 'rgba(0,0,0,0.08)',
  glass: {
    fill: 'rgba(255,255,255,0.66)',
    stroke: 'rgba(0,0,0,0.08)'
  },
  knob: {
    off: '#B7B9C0',
    on: '#FFFFFF'
  },
  neutralTint: 'rgba(0,0,0,0.06)',
  scrim: 'rgba(0,0,0,0.40)',
  success: '#1E9E4A',
  // Foreground variant of `success` for text on success-tint surfaces (AA).
  successText: '#13702F',
  successTint: 'rgba(30,158,74,0.12)',
  text: {
    disabled: 'rgba(17,19,24,0.28)',
    primary: '#11131A',
    secondary: 'rgba(17,19,24,0.62)',
    tertiary: '#525560'
  },
  warning: '#B7791F',
  // Edge of a warning surface: the warning color at 30% (offline banner).
  warningStroke: 'rgba(183,121,31,0.30)',
  // Foreground variant of `warning` for text on warning-tint surfaces (AA).
  warningText: '#7E520F',
  warningTint: 'rgba(183,121,31,0.14)'
} as const

/**
 * Themed semantic colors keyed by THEME value. Both themes expose the
 * exact same semantic keys — a consumer can switch by reading themes[active].
 */
export const THEMES = {
  dark: DARK_COLORS,
  light: LIGHT_COLORS
} as const

// Back-compat: existing imports of `colors` resolve to the dark theme. Keeping
// this alias lets every current StyleSheet / consumer compile unchanged.
export const COLORS = THEMES.dark

// ---------------------------------------------------------------------------
// Spacing — 8pt scale
// ---------------------------------------------------------------------------

export const SPACING = {
  '2xl': 24,
  '3xl': 32,
  lg: 16,
  md: 12,
  sm: 8,
  xl: 20,
  xs: 4
} as const

// ---------------------------------------------------------------------------
// Insets — the component paddings and offsets that sit off the spacing scale,
// in px: the toggle knob's inset in its track, a pill's padding.
// ---------------------------------------------------------------------------

export const INSET = {
  knobInset: 2.5,
  pillX: 11,
  pillY: 5
} as const

// ---------------------------------------------------------------------------
// Layout widths — the max width of a column, in rem: a narrow form or toast,
// the content column, a dialog and a wide dialog.
// ---------------------------------------------------------------------------

export const LAYOUT_WIDTH = {
  content: 28,
  dialog: 32,
  narrow: 24,
  wide: 42
} as const

// The pixels of one rem, the browser default, so a native layout reads the
// same layout width the web one does.
export const REM_IN_PX = 16

// ---------------------------------------------------------------------------
// Border radius
// ---------------------------------------------------------------------------

export const RADIUS = {
  full: 9999,
  lg: 20,
  md: 14,
  sm: 8,
  xl: 26
} as const

// ---------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------

export const FONT_FAMILY = {
  body: 'Inter',
  display: 'Montserrat'
} as const

/** The generic family every font family falls back to. */
export const FONT_FALLBACK = 'sans-serif'

/**
 * The CSS variable the web app's font loader sets for each family (next/font
 * in apps/web/src/app/layout.tsx); the web theme reads it before the family.
 */
export const WEB_FONT_VARIABLE = {
  body: '--font-inter',
  display: '--font-montserrat'
} as const

/** Each entry: { size: number (px), lineHeight: number (px) } */
export const FONT_SIZE = {
  amount: { lineHeight: 24, size: 20 },
  amountHero: { lineHeight: 44, size: 40 },
  body: { lineHeight: 20, size: 14 },
  button: { lineHeight: 20, size: 15 },
  caption: { lineHeight: 15, size: 12 },
  display: { lineHeight: 34, size: 28 },
  heading: { lineHeight: 22, size: 18 },
  label: { lineHeight: 18, size: 13 },
  title: { lineHeight: 20, size: 15 }
} as const

/**
 * Glyph sizes, in px: a font size with no line height, for the initials of an
 * avatar and the glyph of a navigation icon.
 */
export const GLYPH_SIZE = {
  initialsLg: 16,
  initialsMd: 13,
  initialsSm: 10,
  navIcon: 22
} as const

// ---------------------------------------------------------------------------
// Shadows
// ---------------------------------------------------------------------------

/**
 * CSS box-shadow strings — for web (Next.js / Tailwind).
 * Note: `rimLight` is an inset shadow (glass top edge).
 */
export const SHADOWS = {
  accentGlow: '0 12px 30px 0 rgba(255,106,26,0.50)',
  card: '0 18px 44px -6px rgba(0,0,0,0.50), 0 2px 8px 0 rgba(0,0,0,0.28)',
  markerGlow: '0 0 8px 0 rgba(255,255,255,0.60)',
  rimLight: 'inset 0 1px 0 0 rgba(255,255,255,0.18)'
} as const

/**
 * React Native shadow props — parallel to `shadows` above.
 * RN does not support box-shadow; each entry is a style object spread.
 */
export const RN_SHADOWS = {
  accentGlow: {
    elevation: 8,
    shadowColor: '#FF6A1A',
    shadowOffset: { height: 6, width: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15
  },
  card: {
    elevation: 12,
    shadowColor: '#000000',
    shadowOffset: { height: 9, width: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 22
  },
  markerGlow: {
    elevation: 4,
    shadowColor: '#FFFFFF',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4
  }
} as const

// ---------------------------------------------------------------------------
// Motion — the duration (ms) and the easing of each animation: the web
// loading skeleton's shimmer sweep.
// ---------------------------------------------------------------------------

export const MOTION = {
  duration: { shimmer: 1600 },
  easing: { shimmer: 'linear' }
} as const

// ---------------------------------------------------------------------------
// Brand colours — a third party's own marks, drawn as its guidelines give
// them and in no theme: the four colours of the Google glyph.
// ---------------------------------------------------------------------------

export const BRAND_COLORS = {
  google: {
    blue: '#4285F4',
    green: '#34A853',
    red: '#EA4335',
    yellow: '#FBBC05'
  }
} as const

// ---------------------------------------------------------------------------
// Opacity — how far a pressed control fades.
// ---------------------------------------------------------------------------

export const OPACITY = {
  pressed: 0.7
} as const

// ---------------------------------------------------------------------------
// Gradients
// ---------------------------------------------------------------------------

export const GRADIENTS = {
  /** Vertical accent gradient — buttons, toggles-on, logo */
  accent: 'linear-gradient(180deg,#FF8A3D,#FF6A1A)'
} as const

// ---------------------------------------------------------------------------
// Aggregate export
// ---------------------------------------------------------------------------

export const TOKENS = {
  colors: COLORS,
  fontFamily: FONT_FAMILY,
  fontSize: FONT_SIZE,
  gradients: GRADIENTS,
  radius: RADIUS,
  rnShadows: RN_SHADOWS,
  shadows: SHADOWS,
  spacing: SPACING,
  themes: THEMES
} as const

export default TOKENS
