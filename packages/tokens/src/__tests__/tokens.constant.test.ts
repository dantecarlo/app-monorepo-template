import { describe, expect, test } from 'vitest'

import {
  BRAND_COLORS,
  COLORS,
  DEFAULT_THEME,
  FONT_FALLBACK,
  MOTION,
  OPACITY,
  SHARED_COLORS,
  THEME,
  THEMES,
  WEB_FONT_VARIABLE
} from '@/tokens.constant'

// Collect every dot-separated leaf path of a nested object.
const collectLeafPaths = ({
  obj,
  prefix = ''
}: {
  obj: Record<string, unknown>
  prefix?: string
}): string[] =>
  Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      return collectLeafPaths({
        obj: value as Record<string, unknown>,
        prefix: path
      })
    }
    return [path]
  })

describe('theme tokens', () => {
  test('dark and light themes expose an identical semantic key set', () => {
    const darkPaths = collectLeafPaths({
      obj: THEMES.dark as unknown as Record<string, unknown>
    }).sort()
    const lightPaths = collectLeafPaths({
      obj: THEMES.light as unknown as Record<string, unknown>
    }).sort()
    expect(lightPaths).toEqual(darkPaths)
  })

  test('glass recipe values are pinned per theme (drift anchor)', () => {
    expect(THEMES.dark.glass.fill).toBe('rgba(24,27,34,0.42)')
    expect(THEMES.dark.glass.stroke).toBe('rgba(255,255,255,0.10)')
    expect(THEMES.light.glass.fill).toBe('rgba(255,255,255,0.66)')
    expect(THEMES.light.glass.stroke).toBe('rgba(0,0,0,0.08)')
  })

  test('flat colors alias stays bound to the dark theme for back-compat', () => {
    expect(COLORS).toBe(THEMES.dark)
  })

  test('default theme is a member of the theme enum', () => {
    expect(Object.values(THEME)).toContain(DEFAULT_THEME)
    expect(THEMES[DEFAULT_THEME]).toBeDefined()
  })

  test('both themes carry the shared colours', () => {
    expect(SHARED_COLORS).toEqual({
      accent: '#FF6A1A',
      accentInk: '#2A1402',
      accentLight: '#FF8A3D',
      accentTint: 'rgba(255,106,26,0.16)',
      coolGlow: '#5B6CFF'
    })
    Object.entries(SHARED_COLORS).forEach(([key, value]) => {
      expect(THEMES.dark).toHaveProperty(key, value)
      expect(THEMES.light).toHaveProperty(key, value)
    })
  })

  test('the font fallback, the web font variables and the shimmer motion are tokens', () => {
    expect(FONT_FALLBACK).toBe('sans-serif')
    expect(WEB_FONT_VARIABLE).toEqual({
      body: '--font-inter',
      display: '--font-montserrat'
    })
    expect(MOTION).toEqual({
      duration: { shimmer: 1600 },
      easing: { shimmer: 'linear' }
    })
  })

  test('the Google glyph colours and the pressed opacity are tokens', () => {
    expect(BRAND_COLORS).toEqual({
      google: {
        blue: '#4285F4',
        green: '#34A853',
        red: '#EA4335',
        yellow: '#FBBC05'
      }
    })
    expect(OPACITY).toEqual({ pressed: 0.7 })
  })
})
