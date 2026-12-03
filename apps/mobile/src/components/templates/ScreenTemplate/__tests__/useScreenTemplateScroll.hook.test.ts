import { describe, expect, test } from 'vitest'

import { useScreenTemplateScrollState } from '@/components/templates/ScreenTemplate/useScreenTemplateScroll.hook'
import { act, renderHook } from '@/test/test.helper'

describe('useScreenTemplateScrollState', () => {
  test('starts at the top and records a scroll away from it', () => {
    const { result } = renderHook(() => useScreenTemplateScrollState())
    expect(result.current.isScrolled).toBe(false)

    act(() => result.current.setIsScrolled(true))
    expect(result.current.isScrolled).toBe(true)
  })
})
