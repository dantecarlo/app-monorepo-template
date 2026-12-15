import { describe, expect, test, vi } from 'vitest'

import { fromAppQueryClient } from '@/lib/query/appQueryClient.adapter'
import { createQueryClient } from '@/lib/query/createQueryClient.helper'
import type { ICreateQueryClientParams } from '@/lib/query/createQueryClient.type'
import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'

// The limit every items list key below is built with.
const LIST_LIMIT = 50

// The TanStack client under the app's opaque one, so a test reads its cache.
const clientOf = ({ onCaptureError }: ICreateQueryClientParams = {}) =>
  fromAppQueryClient({ client: createQueryClient({ onCaptureError }) })

const listKeyOf = ({ search }: { search: string }) =>
  toQueryKey({
    params: { limit: LIST_LIMIT, search },
    segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.LIST]
  })

const detailKeyOf = ({ id }: { id: string }) =>
  toQueryKey({
    params: { id },
    segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.DETAIL]
  })

describe('createQueryClient', () => {
  test('returns a QueryClient instance', () => {
    const client = clientOf()
    expect(client).toBeDefined()
    expect(typeof client.fetchQuery).toBe('function')
  })

  test('applies 30s stale time by default', () => {
    const client = clientOf()
    const EXPECTED_STALE_MS = 30_000
    expect(client.getDefaultOptions().queries?.staleTime).toBe(
      EXPECTED_STALE_MS
    )
  })

  test('applies retry: 1 for queries', () => {
    const client = clientOf()
    expect(client.getDefaultOptions().queries?.retry).toBe(1)
  })

  test('applies retry: 0 for mutations', () => {
    const client = clientOf()
    expect(client.getDefaultOptions().mutations?.retry).toBe(0)
  })

  test('calls onCaptureError with sanitized queryKey on query failure', async () => {
    const spy = vi.fn()
    const client = clientOf({ onCaptureError: spy })
    const error = new Error('query boom')

    await client
      .fetchQuery({
        queryFn: async () => {
          throw error
        },
        queryKey: ['items', 'account-9f3c-uuid', 'list'],
        retry: false
      })
      .catch(() => undefined)

    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith({
      ctx: expect.objectContaining({
        queryKey: ['items', '[redacted]', 'list'],
        source: 'queryCache'
      }),
      error
    })
  })

  test('redacts the search text of an items list key on query failure', async () => {
    const spy = vi.fn()
    const client = clientOf({ onCaptureError: spy })
    const error = new Error('search boom')

    await client
      .fetchQuery({
        queryFn: async () => {
          throw error
        },
        queryKey: listKeyOf({ search: 'alice' }),
        retry: false
      })
      .catch(() => undefined)

    expect(spy).toHaveBeenCalledWith({
      ctx: expect.objectContaining({
        queryKey: ['items', 'list', '[redacted]'],
        source: 'queryCache'
      }),
      error
    })
  })

  test('redacts a list search that equals a registered segment on query failure', async () => {
    const spy = vi.fn()
    const client = clientOf({ onCaptureError: spy })
    const error = new Error('typed word boom')

    await client
      .fetchQuery({
        queryFn: async () => {
          throw error
        },
        queryKey: listKeyOf({ search: QueryKeySegmentEnum.LIST }),
        retry: false
      })
      .catch(() => undefined)

    expect(spy).toHaveBeenCalledOnce()
    expect(spy).toHaveBeenCalledWith({
      ctx: expect.objectContaining({
        queryKey: ['items', 'list', '[redacted]'],
        source: 'queryCache'
      }),
      error
    })
  })

  test('calls onCaptureError with mutationCache source on mutation failure', async () => {
    const spy = vi.fn()
    const client = clientOf({ onCaptureError: spy })
    const error = new Error('mutation boom')

    await client
      .getMutationCache()
      .build(client, {
        mutationFn: async () => {
          throw error
        },
        retry: false
      })
      .execute(undefined)
      .catch(() => undefined)

    expect(spy).toHaveBeenCalledWith({
      ctx: expect.objectContaining({ source: 'mutationCache' }),
      error
    })
  })

  test('works without an onCaptureError param (default no-op)', async () => {
    const client = clientOf()

    await expect(
      client.fetchQuery({
        queryFn: async () => {
          throw new Error('no-op sink')
        },
        queryKey: ['items'],
        retry: false
      })
    ).rejects.toThrow('no-op sink')
  })

  test.each([
    {
      factory: 'detail',
      queryKey: detailKeyOf({ id: 'list' }),
      value: 'list'
    },
    {
      factory: 'detail',
      queryKey: detailKeyOf({ id: 'items' }),
      value: 'items'
    },
    {
      factory: 'list',
      queryKey: listKeyOf({ search: 'detail' }),
      value: 'detail'
    },
    {
      factory: 'detail',
      queryKey: detailKeyOf({ id: 'a@b.co' }),
      value: 'a@b.co'
    }
  ])(
    'redacts the value of $factory($value) on query failure, whatever it spells',
    async ({ queryKey }) => {
      const spy = vi.fn()
      const client = clientOf({ onCaptureError: spy })

      await client
        .fetchQuery({
          queryFn: async () => {
            throw new Error('typed value boom')
          },
          queryKey,
          retry: false
        })
        .catch(() => undefined)

      expect(spy).toHaveBeenCalledOnce()
      expect(spy).toHaveBeenCalledWith({
        ctx: expect.objectContaining({
          queryKey: [queryKey[0], queryKey[1], '[redacted]'],
          source: 'queryCache'
        }),
        error: expect.any(Error)
      })
    }
  )
})
