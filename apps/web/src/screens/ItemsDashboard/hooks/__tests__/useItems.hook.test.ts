import type { IDataStateError } from '@app/ui-contracts'
import { DataStatusEnum } from '@app/ui-contracts'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { ITEMS_QUERY_KEYS } from '@/screens/ItemsDashboard/services/Items/items.constant'
import { MOCK_ITEM_DTOS } from '@/test/mocks/items.mock'
import {
  createQueryWrapper,
  createTestQueryClient
} from '@/test/query.helper'
import { act, renderHook, waitFor } from '@/test/test.helper'

// ---------------------------------------------------------------------------
// Hoisted mock refs.
//
// The hook's query calls the in-memory getItems collaborator directly, so we
// mock that module (not HTTP — MSW would not intercept an in-memory function).
// We mock only getItems; adaptItems is kept real so adapter logic runs.
// ---------------------------------------------------------------------------

const { mockGetItems } = vi.hoisted(() => ({
  mockGetItems: vi.fn()
}))

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: (key: string) => key
  })
}))

vi.mock(
  '@/screens/ItemsDashboard/services/Items',
  async (importActual) => {
    const actual =
      await importActual<
        typeof import('@/screens/ItemsDashboard/services/Items')
      >()
    return {
      ...actual,
      getItems: mockGetItems
    }
  }
)

// ---------------------------------------------------------------------------
// Module under test (imported after the mock is registered).
// ---------------------------------------------------------------------------

import { useItems } from '@/screens/ItemsDashboard/hooks/useItems.hook'

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useItems', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  test('exposes adapted view models and derived counts on success', async () => {
    mockGetItems.mockResolvedValueOnce(MOCK_ITEM_DTOS)

    const { result } = renderHook(() => useItems(), {
      wrapper: createQueryWrapper()
    })

    await waitFor(() =>
      expect(result.current.itemsState.status).toBe(DataStatusEnum.READY)
    )

    expect(result.current.items).toHaveLength(MOCK_ITEM_DTOS.length)
    expect(result.current.totalCount).toBe(MOCK_ITEM_DTOS.length)
    // Only one of the fixtures has status 'active'.
    expect(result.current.activeCount).toBe(1)
    // The adapter ran — view models expose derived initials.
    expect(result.current.items[0]?.authorInitials).toBe('AB')
  })

  test('is in loading state initially', () => {
    mockGetItems.mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useItems(), {
      wrapper: createQueryWrapper()
    })

    expect(result.current.itemsState).toEqual({
      status: DataStatusEnum.LOADING
    })
    expect(result.current.statsState).toEqual({
      status: DataStatusEnum.LOADING
    })
  })

  test('forwards search and limit to the service when search changes', async () => {
    mockGetItems.mockResolvedValue(MOCK_ITEM_DTOS)

    const { result } = renderHook(() => useItems({ limit: 10 }), {
      wrapper: createQueryWrapper()
    })

    await waitFor(() =>
      expect(result.current.itemsState.status).toBe(DataStatusEnum.READY)
    )

    act(() => result.current.onSearchChange('onboarding'))

    await waitFor(() =>
      expect(mockGetItems).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 10, search: 'onboarding' })
      )
    )
  })

  test('keeps one cache entry per limit, each with its own items', async () => {
    mockGetItems.mockImplementation(async ({ limit }: { limit: number }) =>
      MOCK_ITEM_DTOS.slice(0, limit)
    )
    const queryClient = createTestQueryClient()

    const { result } = renderHook(
      () => ({ one: useItems({ limit: 1 }), two: useItems({ limit: 2 }) }),
      { wrapper: createQueryWrapper({ client: queryClient }) }
    )

    await waitFor(() => {
      expect(result.current.one.itemsState.status).toBe(
        DataStatusEnum.READY
      )
      expect(result.current.two.itemsState.status).toBe(
        DataStatusEnum.READY
      )
    })

    expect(result.current.one.items).toHaveLength(1)
    expect(result.current.two.items).toHaveLength(2)
    expect(mockGetItems).toHaveBeenCalledTimes(2)
    expect(mockGetItems).toHaveBeenCalledWith({ limit: 1, search: '' })
    expect(mockGetItems).toHaveBeenCalledWith({ limit: 2, search: '' })
    const keys = queryClient
      .getQueryCache()
      .findAll({ queryKey: ITEMS_QUERY_KEYS.all })
      .map(({ queryKey }) => queryKey)
    expect(keys).toHaveLength(2)
    expect(keys).toEqual(
      expect.arrayContaining([
        ITEMS_QUERY_KEYS.list({ limit: 1, search: '' }),
        ITEMS_QUERY_KEYS.list({ limit: 2, search: '' })
      ])
    )
  })

  test('reports the failure and runs the query again on retry', async () => {
    mockGetItems.mockRejectedValueOnce(new Error('items down'))
    mockGetItems.mockResolvedValueOnce(MOCK_ITEM_DTOS)

    const { result } = renderHook(() => useItems(), {
      wrapper: createQueryWrapper()
    })

    await waitFor(() =>
      expect(result.current.itemsState.status).toBe(DataStatusEnum.ERROR)
    )
    expect(result.current.statsState.status).toBe(DataStatusEnum.ERROR)
    expect(result.current.items).toEqual([])
    expect(mockGetItems).toHaveBeenCalledOnce()

    act(() => (result.current.itemsState as IDataStateError).onRetry?.())

    await waitFor(() =>
      expect(result.current.itemsState.status).toBe(DataStatusEnum.READY)
    )
    expect(mockGetItems).toHaveBeenCalledTimes(2)
    expect(result.current.items).toHaveLength(MOCK_ITEM_DTOS.length)
  })
})
