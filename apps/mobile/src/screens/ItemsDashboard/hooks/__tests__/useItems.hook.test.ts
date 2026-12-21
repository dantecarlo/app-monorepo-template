import type { IDataStateError } from '@app/ui-contracts'
import { DataStatusEnum } from '@app/ui-contracts'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { itemsQueryKeys } from '@/services/Items/items.constant'
import type { IItemDto } from '@/services/Items/items.type'
import {
  createQueryWrapper,
  createTestQueryClient
} from '@/test/query.helper'
import { act, renderHook, waitFor } from '@/test/test.helper'

// The hook's query calls the in-memory getItems directly, so that function
// is mocked; adaptItems stays real.
const { mockGetItems } = vi.hoisted(() => ({ mockGetItems: vi.fn() }))

vi.mock('@/services/Items', async (importActual) => {
  const actual = await importActual<typeof import('@/services/Items')>()
  return { ...actual, getItems: mockGetItems }
})

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: ({ key }: { key: string }) => key
  })
}))

import { useItems } from '@/screens/ItemsDashboard/hooks/useItems.hook'

const ITEM_DTO: IItemDto = {
  author_id: 'usr_1',
  author_name: 'Alice Brown',
  category: 'UX',
  created_at: '2026-01-01T00:00:00.000Z',
  description: 'Streamline the first-run experience.',
  id: 'item_001',
  status: 'active',
  title: 'Improve onboarding flow',
  updated_at: '2026-01-01T00:00:00.000Z'
}

describe('useItems', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  test('forwards search and limit to the service when search changes', async () => {
    mockGetItems.mockResolvedValue([ITEM_DTO])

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

  test('exposes the loading status while the items are pending', async () => {
    const settled: { resolve: (dtos: IItemDto[]) => void } = {
      resolve: () => undefined
    }
    mockGetItems.mockReturnValue(
      new Promise<IItemDto[]>((resolve) => {
        settled.resolve = resolve
      })
    )

    const { result } = renderHook(() => useItems({ limit: 10 }), {
      wrapper: createQueryWrapper()
    })

    await waitFor(() =>
      expect(result.current.itemsState.status).toBe(DataStatusEnum.LOADING)
    )
    expect(result.current.statsState.status).toBe(DataStatusEnum.LOADING)

    await act(async () => {
      settled.resolve([ITEM_DTO])
    })

    await waitFor(() =>
      expect(result.current.itemsState.status).toBe(DataStatusEnum.READY)
    )
  })

  test('keeps one cache entry per limit, each with its own items', async () => {
    const dtos = [ITEM_DTO, { ...ITEM_DTO, id: 'item_002' }]
    mockGetItems.mockImplementation(async ({ limit }: { limit: number }) =>
      dtos.slice(0, limit)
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
      .findAll({ queryKey: itemsQueryKeys.all })
      .map(({ queryKey }) => queryKey)
    expect(keys).toHaveLength(2)
    expect(keys).toEqual(
      expect.arrayContaining([
        itemsQueryKeys.list({ limit: 1, search: '' }),
        itemsQueryKeys.list({ limit: 2, search: '' })
      ])
    )
  })

  test('reports the failure and runs the query again on retry', async () => {
    mockGetItems.mockRejectedValueOnce(new Error('items down'))
    mockGetItems.mockResolvedValueOnce([ITEM_DTO])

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
    expect(result.current.items).toHaveLength(1)
  })
})
