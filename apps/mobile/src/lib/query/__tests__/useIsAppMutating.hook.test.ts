import { describe, expect, test, vi } from 'vitest'

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: (key: string) => key
  })
}))

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import { useAppMutation } from '@/lib/query/useAppMutation.hook'
import { useIsAppMutating } from '@/lib/query/useIsAppMutating.hook'
import { createQueryWrapper } from '@/test/query.helper'
import { act, renderHook, waitFor } from '@/test/test.helper'

const SAVE_KEY = toQueryKey({
  segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.DETAIL]
})
// A prefix of the key: an exact match does not count it.
const ITEMS_KEY = toQueryKey({ segments: [QueryKeySegmentEnum.ITEMS] })

describe('useIsAppMutating', () => {
  test('is true while a mutation of exactly that key runs, and false once it settles', async () => {
    const pending: { finish: (value: string) => void } = {
      finish: () => undefined
    }
    const { result } = renderHook(
      () => ({
        exact: useIsAppMutating({ key: SAVE_KEY }),
        prefix: useIsAppMutating({ key: ITEMS_KEY }),
        save: useAppMutation({
          key: SAVE_KEY,
          mutation: () =>
            new Promise<string>((resolve) => {
              pending.finish = resolve
            })
        })
      }),
      { wrapper: createQueryWrapper() }
    )

    expect(result.current.exact).toBe(false)

    act(() => result.current.save.mutate(undefined))

    await waitFor(() => expect(result.current.exact).toBe(true))
    expect(result.current.prefix).toBe(false)

    act(() => pending.finish('ok'))

    await waitFor(() => expect(result.current.exact).toBe(false))
  })
})
