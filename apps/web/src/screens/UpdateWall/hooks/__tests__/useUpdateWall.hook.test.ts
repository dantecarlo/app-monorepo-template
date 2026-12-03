import { afterEach, describe, expect, test, vi } from 'vitest'

import { useUpdateWall } from '@/screens/UpdateWall/hooks/useUpdateWall.hook'
import { renderHook } from '@/test/test.helper'

describe('useUpdateWall', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('loads the page again to update', () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { reload })
    const { result } = renderHook(() => useUpdateWall())

    result.current.onUpdate()
    expect(reload).toHaveBeenCalledOnce()
  })
})
