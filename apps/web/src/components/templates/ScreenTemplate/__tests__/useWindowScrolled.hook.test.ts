import { describe, expect, test } from 'vitest'

import { useWindowScrolled } from '@/components/templates/ScreenTemplate/useWindowScrolled.hook'
import { act, fireEvent, renderHook } from '@/test/test.helper'

const SCROLLED_Y = 40

describe('useWindowScrolled', () => {
  test('reports the window as scrolled once it leaves the top', () => {
    const { result } = renderHook(() => useWindowScrolled())
    expect(result.current.isScrolled).toBe(false)

    act(() => {
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        value: SCROLLED_Y
      })
      fireEvent.scroll(window)
    })
    expect(result.current.isScrolled).toBe(true)

    act(() => {
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        value: 0
      })
      fireEvent.scroll(window)
    })
    expect(result.current.isScrolled).toBe(false)
  })
})
