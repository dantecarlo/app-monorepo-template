import { describe, expect, test, vi } from 'vitest'

import { toAppQueryClient } from '@/lib/query/appQueryClient.adapter'
import { AppQueryProvider } from '@/lib/query/AppQueryProvider.provider'
import type { IAppQueryProviderProps } from '@/lib/query/AppQueryProvider.type'
import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import { useAppQuery } from '@/lib/query/useAppQuery.hook'
import { createTestQueryClient } from '@/test/query.helper'
import { renderHook, waitFor } from '@/test/test.helper'

const PROVIDED_KEY = toQueryKey({
  params: { name: 'provided' },
  segments: [QueryKeySegmentEnum.ITEMS]
})
const PROVIDED_DATA = 7

describe('AppQueryProvider', () => {
  test('gives its tree the query client it is handed', async () => {
    const client = createTestQueryClient()
    const Wrapper = ({
      children
    }: Pick<IAppQueryProviderProps, 'children'>) => (
      <AppQueryProvider
        client={toAppQueryClient({ client })}
        notify={vi.fn()}
      >
        {children}
      </AppQueryProvider>
    )

    const { result } = renderHook(
      () =>
        useAppQuery({
          key: PROVIDED_KEY,
          query: async () => PROVIDED_DATA
        }),
      { wrapper: Wrapper }
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBe(PROVIDED_DATA)
    expect(client.getQueryData(PROVIDED_KEY)).toBe(PROVIDED_DATA)
  })
})
