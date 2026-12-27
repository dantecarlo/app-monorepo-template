import { type IQueryAnswer, URL_QUERY_SEPARATOR } from '@app/core'

import {
  DEFAULT_ITEMS_LIMIT,
  ITEM_FETCH_DELAY_MS,
  ITEMS_API_URL,
  ITEMS_SEARCH_PARAM,
  LIST_FETCH_DELAY_MS,
  MOCK_ITEM_SEEDS,
  MS_PER_HOUR,
  NO_ITEMS
} from '@/services/Items/items.constant'
import type {
  IGetItemParams,
  IGetItemsParams,
  IItemDto
} from '@/services/Items/items.type'

// ---------------------------------------------------------------------------
// The items source: what the items services read, each answer shaped as a
// database client answers, { data, error }. This is the seam a project
// replaces with its own backend, such as a Supabase table query or RPC; the
// services above it stay one runner call each.
// ---------------------------------------------------------------------------

const now = new Date()
const toIsoHoursAgo = ({ hoursAgo }: { hoursAgo: number }) =>
  new Date(now.getTime() - hoursAgo * MS_PER_HOUR).toISOString()

const mockItems: IItemDto[] = MOCK_ITEM_SEEDS.map(
  ({ createdHoursAgo, updatedHoursAgo, ...item }) => ({
    ...item,
    created_at: toIsoHoursAgo({ hoursAgo: createdHoursAgo }),
    updated_at: toIsoHoursAgo({ hoursAgo: updatedHoursAgo })
  })
)

const waitFor = ({ ms }: { ms: number }): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })

const holdsSearch = ({
  item,
  search
}: {
  item: IItemDto
  search: string
}): boolean =>
  [item.title, item.description, item.category].some((text) =>
    text.toLowerCase().includes(search)
  )

/** The in-memory items whose title, description or category holds the search, up to the limit. */
export const answerItems = async ({
  limit = DEFAULT_ITEMS_LIMIT,
  search
}: IGetItemsParams): Promise<IQueryAnswer<IItemDto[]>> => {
  await waitFor({ ms: LIST_FETCH_DELAY_MS })
  const term = search?.toLowerCase()
  const matches = term
    ? mockItems.filter((item) => holdsSearch({ item, search: term }))
    : mockItems
  return { data: matches.slice(0, limit), error: null }
}

/** The in-memory item of an id, or no data when no item has it. */
export const answerItem = async ({
  itemId
}: IGetItemParams): Promise<IQueryAnswer<IItemDto | null>> => {
  await waitFor({ ms: ITEM_FETCH_DELAY_MS })
  return {
    data: mockItems.find((item) => item.id === itemId) ?? null,
    error: null
  }
}

/**
 * The items endpoint's answer over HTTP: its items, or the status of a
 * response that is not OK as the error. Tests intercept the request with
 * MSW (src/test/mocks/handlers.ts) instead of mocking fetch.
 */
export const requestItems = async ({
  limit = DEFAULT_ITEMS_LIMIT,
  search
}: IGetItemsParams): Promise<IQueryAnswer<IItemDto[]>> => {
  const params = new URLSearchParams({ limit: String(limit) })
  if (search) params.set(ITEMS_SEARCH_PARAM, search)

  const response = await fetch(
    [ITEMS_API_URL, params.toString()].join(URL_QUERY_SEPARATOR)
  )

  return response.ok
    ? { data: (await response.json()) as IItemDto[], error: null }
    : { data: NO_ITEMS, error: { status: response.status } }
}
