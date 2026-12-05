import { AppError } from '@app/core'
import { resources } from '@app/i18n'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

// The real in-memory source answers every test but the error ones, which
// make it answer an error the way a database client does.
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

import {
  ITEMS_API_URL,
  ITEMS_FETCH_ERROR
} from '@/services/Items/items.constant'
import {
  fetchItems,
  getItem,
  getItems
} from '@/services/Items/items.service'
import { MOCK_ITEM_DTOS } from '@/test/mocks/items.mock'
import { server } from '@/test/mocks/server'

// ---------------------------------------------------------------------------
// HTTP service — exercised against MSW (no vi.mock of fetch).
// ---------------------------------------------------------------------------

type LanguageType = keyof typeof resources

const LANGUAGES = Object.keys(resources) as LanguageType[]

// Whether a catalog holds a message under a dotted key.
const hasMessage = ({
  key,
  language
}: {
  key: string
  language: LanguageType
}): boolean =>
  typeof key
    .split('.')
    .reduce<unknown>(
      (node, segment) =>
        typeof node === 'object' && node !== null
          ? (node as Record<string, unknown>)[segment]
          : undefined,
      resources[language].translation
    ) === 'string'

const SOURCE_ERROR = { code: '42501', message: 'permission denied' }

// The in-memory source waits a simulated network delay: fake timers keep
// these tests instant and deterministic.
describe('getItems and getItem (in-memory source)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('getItems resolves the items the source answers', async () => {
    const promise = getItems({ limit: 2 })
    await vi.runAllTimersAsync()
    const items = await promise

    expect(items.map(({ id }) => id)).toEqual(['item_001', 'item_002'])
  })

  test('getItem resolves the item of a known id', async () => {
    const promise = getItem({ itemId: 'item_002' })
    await vi.runAllTimersAsync()

    expect((await promise)?.id).toBe('item_002')
  })

  test('getItem resolves null for an id no item has', async () => {
    const promise = getItem({ itemId: 'does-not-exist' })
    await vi.runAllTimersAsync()

    expect(await promise).toBeNull()
  })

  test('getItems rejects with the items fetch AppError when the source answers an error', async () => {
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

describe('fetchItems', () => {
  test('returns the items returned by the endpoint', async () => {
    const items = await fetchItems({})
    expect(items).toHaveLength(MOCK_ITEM_DTOS.length)
    expect(items[0]?.id).toBe('item_001')
  })

  test('forwards the search query to the endpoint', async () => {
    const items = await fetchItems({ search: 'onboarding' })
    expect(items).toHaveLength(1)
    expect(items[0]?.title).toMatch(/onboarding/i)
  })

  test('rejects with the items fetch AppError when the endpoint fails', async () => {
    server.use(
      http.get(ITEMS_API_URL, () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 })
      )
    )

    const rejection = await fetchItems({}).catch((error: unknown) => error)

    expect(rejection).toBeInstanceOf(AppError)
    expect(rejection).toMatchObject(ITEMS_FETCH_ERROR)
    expect(
      LANGUAGES.map((language) =>
        hasMessage({ key: ITEMS_FETCH_ERROR.messageKey, language })
      )
    ).toEqual(LANGUAGES.map(() => true))
  })
})
