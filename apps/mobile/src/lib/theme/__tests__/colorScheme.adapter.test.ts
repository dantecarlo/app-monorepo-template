import { THEME, THEMES } from '@app/tokens'
import { afterEach, describe, expect, test } from 'vitest'

import { applyTheme } from '@/lib/theme/colorScheme.adapter'
import { useThemeTokens } from '@/lib/theme/useThemeTokens.hook'
import { renderHook } from '@/test/test.helper'

describe('applyTheme', () => {
  afterEach(() => {
    applyTheme({ theme: THEME.DARK })
  })

  test('applies a theme to the live color scheme', () => {
    const { rerender, result } = renderHook(() => useThemeTokens())
    expect(result.current.theme).toBe(THEME.DARK)

    applyTheme({ theme: THEME.LIGHT })
    rerender()
    expect(result.current).toEqual({
      colors: THEMES.light,
      theme: THEME.LIGHT
    })

    applyTheme({ theme: THEME.DARK })
    rerender()
    expect(result.current).toEqual({
      colors: THEMES.dark,
      theme: THEME.DARK
    })
  })
})
