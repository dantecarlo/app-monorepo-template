import { Linking } from 'react-native'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { useUpdateWall } from '@/screens/UpdateWall/hooks/useUpdateWall.hook'
import { updateWallStoreUrl } from '@/screens/UpdateWall/UpdateWall.constant'
import { renderHook } from '@/test/test.helper'

describe('useUpdateWall (mobile)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('opens the store page to update', () => {
    const openURL = vi.spyOn(Linking, 'openURL')
    const { result } = renderHook(() => useUpdateWall())

    result.current.onUpdate()
    expect(openURL).toHaveBeenCalledWith(updateWallStoreUrl)
  })
})
