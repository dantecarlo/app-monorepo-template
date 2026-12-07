import { DEFAULT_THEME, ThemeEnum } from '@app/tokens'
import type { ReactNode } from 'react'
import { describe, expect, test, vi } from 'vitest'

import {
  ThemeControllerContext,
  useTheme
} from '@/lib/theme/useTheme.hook'
import type { IUseThemeResult } from '@/lib/theme/useTheme.type'
import { renderHook } from '@/test/test.helper'

describe('useTheme', () => {
  test('reads the theme controller its ThemeProvider fills', () => {
    const controller: IUseThemeResult = {
      setTheme: vi.fn(),
      theme: ThemeEnum.LIGHT
    }
    const Filled = ({ children }: { children: ReactNode }) => (
      <ThemeControllerContext value={controller}>
        {children}
      </ThemeControllerContext>
    )
    const { result } = renderHook(() => useTheme(), { wrapper: Filled })

    expect(result.current).toBe(controller)
  })

  test('reads the default theme and ignores a change outside any ThemeProvider', () => {
    const Bare = ({ children }: { children: ReactNode }) => children
    const { result } = renderHook(() => useTheme(), { wrapper: Bare })

    expect(result.current.theme).toBe(DEFAULT_THEME)
    expect(result.current.setTheme(ThemeEnum.LIGHT)).toBeUndefined()
  })
})
