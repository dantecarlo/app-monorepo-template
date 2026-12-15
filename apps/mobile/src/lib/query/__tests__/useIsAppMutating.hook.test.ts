import { describe, expect, test, vi } from 'vitest'

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: ({ key }: { key: string }) => key
  })
}))

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'
import { useAppMutation } from '@/lib/query/useAppMutation.hook'
import { useIsAppMutating } from '@/lib/query/useIsAppMutating.hook'
import { createQueryWrapper } from '@/test/query.helper'
import { act, renderHook, waitFor } from '@/test/test.helper'

const saveKey = toQueryKey({
  segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.DETAIL]
})
// A prefix of the key: an exact match does not count it.
const itemsKey = toQueryKey({ segments: [QueryKeySegmentEnum.ITEMS] })

describe('useIsAppMutating', () => {
  test('is true while a mutation of exactly that key runs, and false once it settles', async () => {
    const pending: { finish: (value: string) => void } = {
      finish: () => undefined
    }
    const { result } = renderHook(
      () => ({
        exact: useIsAppMutating({ key: saveKey }),
        prefix: useIsAppMutating({ key: itemsKey }),
        save: useAppMutation({
          key: saveKey,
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
