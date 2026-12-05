import { QueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  test,
  vi
} from 'vitest'

import { fromAppQueryClient } from '@/lib/query/appQueryClient.adapter'
import { createQueryClient } from '@/lib/query/createQueryClient.helper'
import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import type {
  AppQueryAdapterType,
  IAppQueryParams
} from '@/lib/query/useAppQuery.type'
import {
  createQueryWrapper,
  createTestQueryClient
} from '@/test/query.helper'
import { act, renderHook, waitFor } from '@/test/test.helper'

// ---------------------------------------------------------------------------
// Mock the toast store, so a test sees any toast useAppQuery would queue: a
// failed query shows on its screen's ErrorState, never as a toast.
// ---------------------------------------------------------------------------

const { mockAddToast } = vi.hoisted(() => ({ mockAddToast: vi.fn() }))

vi.mock('@/stores/toast.store', () => ({
  useToastStore: (
    selector: (s: { add: typeof mockAddToast }) => unknown
  ) => selector({ add: mockAddToast })
}))

import { useAppQuery } from '@/lib/query/useAppQuery.hook'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// A key of its own per test, so no two tests share a cache entry.
const keyOf = ({ name }: { name: string }) =>
  toQueryKey({ params: { name }, segments: [QueryKeySegmentEnum.ITEMS] })

// Resolves after every timer already scheduled with no delay has run.
const flushPendingTimers = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve)
  })

const ROWS = [{ id: 'row-1' }, { id: 'row-2' }]
const FRESH_FOR_MS = 60_000

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useAppQuery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test("returns only the fields of the app's own query result", async () => {
    const { result } = renderHook(
      () =>
        useAppQuery({
          key: keyOf({ name: 'fields' }),
          query: async () => 42
        }),
      { wrapper: createQueryWrapper() }
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(Object.keys(result.current).sort()).toEqual([
      'data',
      'error',
      'isError',
      'isFetching',
      'isLoading',
      'isSuccess',
      'refetch'
    ])
    expect(result.current).toEqual({
      data: 42,
      error: null,
      isError: false,
      isFetching: false,
      isLoading: false,
      isSuccess: true,
      refetch: expect.any(Function)
    })
  })

  test('hands the view what its adapter makes of the DTO', async () => {
    const adapter = vi.fn(({ dto }: { dto: typeof ROWS }) => dto.length)
    const { result } = renderHook(
      () =>
        useAppQuery({
          adapter,
          key: keyOf({ name: 'adapted' }),
          query: async () => ROWS
        }),
      { wrapper: createQueryWrapper() }
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBe(ROWS.length)
    expect(adapter).toHaveBeenCalledWith({ dto: ROWS })
    expectTypeOf(result.current.data).toEqualTypeOf<number | undefined>()
  })

  test('is loading while its query is pending, and not once it resolves', async () => {
    const settled: { resolve: (rows: typeof ROWS) => void } = {
      resolve: () => undefined
    }
    const pending = new Promise<typeof ROWS>((resolve) => {
      settled.resolve = resolve
    })
    const { result } = renderHook(
      () =>
        useAppQuery({
          key: keyOf({ name: 'pending' }),
          query: () => pending
        }),
      { wrapper: createQueryWrapper() }
    )

    await waitFor(() => expect(result.current.isLoading).toBe(true))
    expect(result.current).toMatchObject({
      data: undefined,
      isFetching: true,
      isSuccess: false
    })

    await act(async () => {
      settled.resolve(ROWS)
    })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data).toEqual(ROWS)
  })

  test("refuses at compile time an adapter whose input is not the query's output", () => {
    type RowsAdapterSlotType = NonNullable<
      IAppQueryParams<typeof ROWS, number>['adapter']
    >

    expectTypeOf<
      AppQueryAdapterType<typeof ROWS, number>
    >().toExtend<RowsAdapterSlotType>()
    expectTypeOf<
      AppQueryAdapterType<string, number>
    >().not.toExtend<RowsAdapterSlotType>()
  })

  test('queues no toast when the query fails, however many components observe it', async () => {
    const params = {
      key: keyOf({ name: 'boom' }),
      query: async (): Promise<number> => {
        throw new Error('network down')
      }
    }
    const { result } = renderHook(
      () => ({ first: useAppQuery(params), second: useAppQuery(params) }),
      { wrapper: createQueryWrapper() }
    )

    await waitFor(() => expect(result.current.first.isError).toBe(true))
    expect(result.current.second.isError).toBe(true)
    await act(flushPendingTimers)

    expect(mockAddToast).not.toHaveBeenCalled()
  })
})

// A query whose input is not known yet is passed as undefined: it does not
// run, and nothing invents an input for it.
describe('useAppQuery with an unknown input', () => {
  test('never runs a query passed as undefined', async () => {
    const { result } = renderHook(
      () =>
        useAppQuery<number>({
          key: keyOf({ name: 'held' }),
          query: undefined
        }),
      { wrapper: createQueryWrapper() }
    )

    await act(flushPendingTimers)

    expect(result.current.data).toBeUndefined()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.isFetching).toBe(false)
  })

  test('runs the query once it is defined, with the input it closes over', async () => {
    const read = vi.fn(async ({ id }: { id: string }) => `row ${id}`)
    const { result } = renderHook(
      () => {
        const [id, setId] = useState<string | undefined>(undefined)
        const query = useAppQuery({
          key: keyOf({ name: `row-${id ?? 'unknown'}` }),
          query: id === undefined ? undefined : () => read({ id })
        })
        return { query, setId }
      },
      { wrapper: createQueryWrapper() }
    )
    await act(flushPendingTimers)
    expect(read).not.toHaveBeenCalled()

    act(() => result.current.setId('row-7'))

    await waitFor(() =>
      expect(result.current.query.data).toBe('row row-7')
    )
    expect(read).toHaveBeenCalledTimes(1)
    expect(read).toHaveBeenCalledWith({ id: 'row-7' })
  })

  test('refetch of a query passed as undefined runs nothing', async () => {
    const client = createTestQueryClient()
    const { result } = renderHook(
      () =>
        useAppQuery<number>({
          key: keyOf({ name: 'held-refetch' }),
          query: undefined
        }),
      { wrapper: createQueryWrapper({ client }) }
    )

    await act(() => result.current.refetch())

    expect(result.current.data).toBeUndefined()
    expect(result.current.isError).toBe(false)
    expect(
      client
        .getQueryCache()
        .find({ queryKey: keyOf({ name: 'held-refetch' }) })?.state
        .fetchStatus
    ).toBe('idle')
  })
})

// The options a query hook forwards to the query, each seen through what it
// changes: how often the query runs, what a new key shows first, and what the
// cached query holds.
describe('useAppQuery options', () => {
  test('retries a failed query as many times as retry says', async () => {
    // No delay between attempts, so the retry lands inside one waitFor.
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, retryDelay: 0 } }
    })
    const query = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Error('first attempt'))
      .mockResolvedValueOnce(2)
    const { result } = renderHook(
      () =>
        useAppQuery({ key: keyOf({ name: 'retried' }), query, retry: 1 }),
      { wrapper: createQueryWrapper({ client }) }
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBe(2)
    expect(query).toHaveBeenCalledTimes(2)
  })

  test("keeps the previous key's data while the next key loads, with keepPreviousData", async () => {
    const { rerender, result } = renderHook(
      ({ page }: { page: number }) =>
        useAppQuery<string>({
          keepPreviousData: true,
          key: keyOf({ name: `page-${page}` }),
          query:
            page === 1
              ? async () => 'page one'
              : () => new Promise<string>(() => {})
        }),
      { initialProps: { page: 1 }, wrapper: createQueryWrapper() }
    )
    await waitFor(() => expect(result.current.data).toBe('page one'))

    rerender({ page: 2 })

    expect(result.current.data).toBe('page one')
    expect(result.current.isLoading).toBe(false)
  })

  test('hands staleTime and networkMode to the query', async () => {
    const client = createTestQueryClient()
    const key = keyOf({ name: 'fresh' })
    const { result } = renderHook(
      () =>
        useAppQuery({
          key,
          networkMode: 'always',
          query: async () => 3,
          staleTime: FRESH_FOR_MS
        }),
      { wrapper: createQueryWrapper({ client }) }
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const query = client.getQueryCache().find({ queryKey: key })

    expect(query?.options).toEqual(
      expect.objectContaining({
        networkMode: 'always',
        staleTime: FRESH_FOR_MS
      })
    )
    expect(query?.isStale()).toBe(false)
  })

  test("keeps the client's defaults for every option it leaves out", async () => {
    const client = fromAppQueryClient({ client: createQueryClient() })
    const key = keyOf({ name: 'defaults' })
    const { result } = renderHook(
      () => useAppQuery({ key, query: async () => 4 }),
      { wrapper: createQueryWrapper({ client }) }
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const query = client.getQueryCache().find({ queryKey: key })

    expect(query?.options).toEqual(
      expect.objectContaining(client.getDefaultOptions().queries)
    )
  })

  test('keeps the same result object across a rerender while its fields are unchanged', async () => {
    const adaptRows = ({ dto }: { dto: typeof ROWS }) =>
      dto.map(({ id }) => id)
    const { rerender, result } = renderHook(
      () =>
        useAppQuery({
          adapter: adaptRows,
          key: keyOf({ name: 'stable' }),
          query: async () => ROWS
        }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const first = result.current

    rerender()

    expect(result.current).toBe(first)
  })
})
