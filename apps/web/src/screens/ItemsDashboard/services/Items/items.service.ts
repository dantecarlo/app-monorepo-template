import { runQuery } from '@app/core'

import type { IItemDto } from '@/screens/ItemsDashboard/models/Item.type'
import { ITEMS_FETCH_ERROR } from '@/screens/ItemsDashboard/services/Items/items.constant'
import type {
  IGetItemParams,
  IGetItemsParams
} from '@/screens/ItemsDashboard/services/Items/items.type'
import {
  answerItem,
  answerItems,
  requestItems
} from '@/screens/ItemsDashboard/services/Items/itemsSource.helper'

// Each service is one runner call: it names the source it reads and the
// AppError a failure becomes, and returns the raw DTOs for an adapter.

/** The items whose title, description or category holds the search, up to the limit. */
export const getItems = (params: IGetItemsParams): Promise<IItemDto[]> =>
  runQuery({ error: ITEMS_FETCH_ERROR, query: answerItems(params) })

/** The item of an id, or null when no item has it. */
export const getItem = (
  params: IGetItemParams
): Promise<IItemDto | null> =>
  runQuery({ error: ITEMS_FETCH_ERROR, query: answerItem(params) })

/** The items endpoint's items, over HTTP. */
export const fetchItems = (params: IGetItemsParams): Promise<IItemDto[]> =>
  runQuery({ error: ITEMS_FETCH_ERROR, query: requestItems(params) })
