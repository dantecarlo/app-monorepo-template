import { runQuery } from '@app/core'

import { ITEMS_FETCH_ERROR } from '@/services/Items/items.constant'
import type {
  IGetItemParams,
  IGetItemsParams,
  IItemDto
} from '@/services/Items/items.type'
import {
  answerItem,
  answerItems
} from '@/services/Items/itemsSource.helper'

// Each service is one runner call: it names the source it reads and the
// AppError a failure becomes, and returns the raw DTOs for an adapter.

/** The items whose title, description or category holds the search, up to the limit. */
export const getItems = ({
  limit,
  search
}: IGetItemsParams): Promise<IItemDto[]> =>
  runQuery({
    error: ITEMS_FETCH_ERROR,
    query: () => answerItems({ limit, search })
  })

/** The item of an id, or null when no item has it. */
export const getItem = ({
  itemId
}: IGetItemParams): Promise<IItemDto | null> =>
  runQuery({
    error: ITEMS_FETCH_ERROR,
    query: () => answerItem({ itemId })
  })
