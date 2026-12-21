import type { IQueryAnswer } from '@app/core'

import {
  DEFAULT_ITEMS_LIMIT,
  ITEM_FETCH_DELAY_MS,
  LIST_FETCH_DELAY_MS
} from '@/services/Items/items.constant'
import type {
  IGetItemParams,
  IGetItemsParams,
  IItemDto
} from '@/services/Items/items.type'
import { MOCK_ITEMS } from '@/services/Items/itemsSource.constant'

// ---------------------------------------------------------------------------
// The items source: what the items services read, each answer shaped as a
// database client answers, { data, error }. This is the seam a project
// replaces with its own backend, such as a Supabase table query or RPC; the
// services above it stay one runner call each.
// ---------------------------------------------------------------------------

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
    ? MOCK_ITEMS.filter((item) => holdsSearch({ item, search: term }))
    : MOCK_ITEMS
  return { data: matches.slice(0, limit), error: null }
}

/** The in-memory item of an id, or no data when no item has it. */
export const answerItem = async ({
  itemId
}: IGetItemParams): Promise<IQueryAnswer<IItemDto | null>> => {
  await waitFor({ ms: ITEM_FETCH_DELAY_MS })
  return {
    data: MOCK_ITEMS.find((item) => item.id === itemId) ?? null,
    error: null
  }
}
