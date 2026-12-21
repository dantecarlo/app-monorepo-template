import { THEME } from '@app/tokens'
import { beforeEach, describe, expect, test } from 'vitest'

import { THEME_ATTRIBUTE } from '@/lib/theme/theme.constant'
import { useThemeBootstrap } from '@/providers/ThemeProvider/useThemeBootstrap.hook'
import { useThemeStore } from '@/stores/theme.store'
import { renderHook } from '@/test/test.helper'

describe('useThemeBootstrap', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: THEME.DARK })
  })

  test('adopts the theme already painted on the document element', () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, THEME.LIGHT)

    renderHook(() => useThemeBootstrap())

    expect(useThemeStore.getState().theme).toBe(THEME.LIGHT)
  })

  test('leaves the store untouched when the painted value is not a theme', () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, 'sepia')

    renderHook(() => useThemeBootstrap())

    expect(useThemeStore.getState().theme).toBe(THEME.DARK)
  })
})
