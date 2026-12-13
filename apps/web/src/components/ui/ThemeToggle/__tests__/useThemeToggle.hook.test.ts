import { ThemeEnum } from '@app/tokens'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

const setTheme = vi.fn()
const themeState: { current: string } = { current: ThemeEnum.DARK }

vi.mock('@/lib/theme/useTheme.hook', () => ({
  useTheme: () => ({ setTheme, theme: themeState.current })
}))

import { useThemeToggle } from '@/components/ui/ThemeToggle/useThemeToggle.hook'

describe('useThemeToggle', () => {
  test('isLight is false when the active theme is dark', () => {
    themeState.current = ThemeEnum.DARK
    const { result } = renderHook(() => useThemeToggle())
    expect(result.current.isLight).toBe(false)
  })

  test('isLight is true when the active theme is light', () => {
    themeState.current = ThemeEnum.LIGHT
    const { result } = renderHook(() => useThemeToggle())
    expect(result.current.isLight).toBe(true)
  })

  test('onValueChange(true) sets the light theme', () => {
    themeState.current = ThemeEnum.DARK
    const { result } = renderHook(() => useThemeToggle())
    act(() => result.current.onValueChange(true))
    expect(setTheme).toHaveBeenCalledWith(ThemeEnum.LIGHT)
  })

  test('onValueChange(false) sets the dark theme', () => {
    themeState.current = ThemeEnum.LIGHT
    const { result } = renderHook(() => useThemeToggle())
    act(() => result.current.onValueChange(false))
    expect(setTheme).toHaveBeenCalledWith(ThemeEnum.DARK)
  })
})
