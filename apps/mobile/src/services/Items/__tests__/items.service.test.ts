import { AppError } from '@app/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { ITEMS_FETCH_ERROR } from '@/services/Items/items.constant'

// The real in-memory source answers every test but one, which makes it
// answer an error the way a database client does.
const { mockAnswerItem, mockAnswerItems } = vi.hoisted(() => ({
  mockAnswerItem: vi.fn(),
  mockAnswerItems: vi.fn()
}))

vi.mock('@/services/Items/itemsSource.helper', async (importActual) => {
  const actual =
    await importActual<
      typeof import('@/services/Items/itemsSource.helper')
    >()
  mockAnswerItems.mockImplementation(actual.answerItems)
  mockAnswerItem.mockImplementation(actual.answerItem)
  return {
    ...actual,
    answerItem: mockAnswerItem,
    answerItems: mockAnswerItems
  }
})

import { getItem, getItems } from '@/services/Items/items.service'

const SOURCE_ERROR = { code: '42501', message: 'permission denied' }

// The mobile service is a mock backed by an in-memory list with a simulated
// network delay. Fake timers keep these tests instant and deterministic.

describe('items.service (mock backend)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('getItems resolves the full list when no search is given', async () => {
    const promise = getItems({})
    await vi.runAllTimersAsync()
    const items = await promise
    expect(items.length).toBeGreaterThan(0)
    expect(items[0]?.id).toBe('item_001')
  })

  test('getItems filters by a case-insensitive search term', async () => {
    const promise = getItems({ search: 'DARK' })
    await vi.runAllTimersAsync()
    const items = await promise
    expect(items).toHaveLength(1)
    expect(items[0]?.title).toMatch(/dark mode/i)
  })

  test('getItems respects the limit', async () => {
    const promise = getItems({ limit: 2 })
    await vi.runAllTimersAsync()
    const items = await promise
    expect(items).toHaveLength(2)
  })

  test('getItem returns the matching item by id', async () => {
    const promise = getItem({ itemId: 'item_002' })
    await vi.runAllTimersAsync()
    const item = await promise
    expect(item?.id).toBe('item_002')
  })

  test('getItem returns null for an unknown id (null-guard)', async () => {
    const promise = getItem({ itemId: 'does-not-exist' })
    await vi.runAllTimersAsync()
    const item = await promise
    expect(item).toBeNull()
  })

  test('rejects with the items fetch AppError when the source answers an error', async () => {
    mockAnswerItems.mockResolvedValueOnce({
      data: null,
      error: SOURCE_ERROR
    })

    const rejection = await getItems({}).catch((error: unknown) => error)

    expect(rejection).toBeInstanceOf(AppError)
    expect(rejection).toMatchObject({
      ...ITEMS_FETCH_ERROR,
      cause: SOURCE_ERROR
    })
  })

  test('getItem rejects with the items fetch AppError when the source answers an error', async () => {
    mockAnswerItem.mockResolvedValueOnce({
      data: null,
      error: SOURCE_ERROR
    })

    const rejection = await getItem({ itemId: 'item_001' }).catch(
      (error: unknown) => error
    )

    expect(rejection).toBeInstanceOf(AppError)
    expect(rejection).toMatchObject({
      ...ITEMS_FETCH_ERROR,
      cause: SOURCE_ERROR
    })
  })
})
