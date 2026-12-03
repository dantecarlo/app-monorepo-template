import { AppError } from '@app/core'
import { resources } from '@app/i18n'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'

import {
  ITEMS_API_URL,
  ITEMS_FETCH_ERROR
} from '@/screens/ItemsDashboard/services/Items/items.constant'
import { fetchItems } from '@/screens/ItemsDashboard/services/Items/items.service'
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
