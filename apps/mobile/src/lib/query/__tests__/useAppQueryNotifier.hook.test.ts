import type { ReactNode } from 'react'
import { describe, expect, test, vi } from 'vitest'

import { useAppQueryNotifier } from '@/lib/query/useAppQueryNotifier.hook'
import { createQueryWrapper } from '@/test/query.helper'
import { renderHook } from '@/test/test.helper'

describe('useAppQueryNotifier', () => {
  test('reads the notifier its AppQueryProvider is given', () => {
    const notify = vi.fn()
    const { result } = renderHook(() => useAppQueryNotifier(), {
      wrapper: createQueryWrapper({ notify })
    })

    result.current({ message: 'Saved', variant: 'success' })

    expect(notify).toHaveBeenCalledExactlyOnceWith({
      message: 'Saved',
      variant: 'success'
    })
  })

  test('ignores a notice outside any AppQueryProvider', () => {
    const Bare = ({ children }: { children: ReactNode }) => children
    const { result } = renderHook(() => useAppQueryNotifier(), {
      wrapper: Bare
    })

    expect(
      result.current({ message: 'Saved', variant: 'success' })
    ).toBeUndefined()
  })
})
