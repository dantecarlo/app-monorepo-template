import { ThemeEnum } from '@app/tokens'
import { render } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'

import { THEME_ATTRIBUTE } from '@/lib/theme/theme.constant'
import { useTheme } from '@/lib/theme/useTheme.hook'
import { ThemeProvider } from '@/providers/ThemeProvider/ThemeProvider.provider'
import { useThemeStore } from '@/stores/theme.store'
import { act, renderHook } from '@/test/test.helper'

describe('ThemeProvider', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: ThemeEnum.DARK })
  })

  test('renders children', () => {
    const { getByText } = render(
      <ThemeProvider>
        <span>child</span>
      </ThemeProvider>
    )

    expect(getByText('child')).toBeDefined()
  })

  test('adopts the painted theme attribute into the store on mount', () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, ThemeEnum.LIGHT)

    const { unmount } = render(
      <ThemeProvider>
        <div />
      </ThemeProvider>
    )

    expect(useThemeStore.getState().theme).toBe(ThemeEnum.LIGHT)
    unmount()
  })

  test('hands its children the theme controller of lib/theme', () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, ThemeEnum.DARK)
    const { result } = renderHook(() => useTheme(), {
      wrapper: ThemeProvider
    })

    act(() => {
      result.current.setTheme(ThemeEnum.LIGHT)
    })

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(
      ThemeEnum.LIGHT
    )
    expect(result.current.theme).toBe(ThemeEnum.LIGHT)
  })
})
