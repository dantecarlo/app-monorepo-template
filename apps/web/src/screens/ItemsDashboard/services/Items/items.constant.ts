import type { RunQueryErrorDescriptorType } from '@app/core'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import type { IItemDto } from '@/screens/ItemsDashboard/models/Item.type'

// ---------------------------------------------------------------------------
// Time units — used by the relative-time adapter.
// ---------------------------------------------------------------------------

export const HOURS_PER_DAY = 24
export const MINUTES_PER_HOUR = 60
export const MS_PER_HOUR = 3_600_000
export const MS_PER_MINUTE = 60_000

// The unit an item's age is told in; each value is the leaf of its message
// under items.age in the catalogs ("{count}h ago").
export enum ItemAgeUnitEnum {
  DAYS = 'days',
  HOURS = 'hours',
  JUST_NOW = 'justNow',
  MINUTES = 'minutes'
}

// ---------------------------------------------------------------------------
// In-memory source tuning — replace the source with a real backend.
// ---------------------------------------------------------------------------

export const DEFAULT_ITEMS_LIMIT = 50
export const ITEM_FETCH_DELAY_MS = 100
export const LIST_FETCH_DELAY_MS = 250

// The AppError a failed items read becomes, and its catalog message.
export const ITEMS_FETCH_ERROR = {
  code: 'ITEMS_FETCH_FAILED',
  messageKey: 'items.error.fetch'
} as const satisfies RunQueryErrorDescriptorType

// The data of an answer that holds no items: a failed request's.
export const NO_ITEMS: IItemDto[] = []

// ---------------------------------------------------------------------------
// HTTP endpoints — used by the fetch-based service variant. Centralized here
// so the URL is never a magic string and MSW handlers can target it.
//
// An absolute URL is used so fetch resolves the same way under Node (tests)
// and the browser. Point API_BASE_URL at an env value in a real app.
// ---------------------------------------------------------------------------

export const API_BASE_URL = 'http://localhost:3000'
export const ITEMS_API_PATH = '/api/items'
export const ITEMS_API_URL = `${API_BASE_URL}${ITEMS_API_PATH}`

// Relative "hours ago" offsets used to build deterministic mock timestamps.
// Keys are sorted ascending to satisfy the sort-keys rule.
export const MOCK_HOURS_AGO = {
  EIGHT: 8,
  HALF: 0.5,
  ONE: 1,
  ONE_DAY: 24,
  SIX: 6,
  THREE: 3,
  THREE_DAYS: 72,
  TWO: 2,
  TWO_DAYS: 48
} as const

// ---------------------------------------------------------------------------
// Query keys — the items domain owns them, built from the registered
// segments of lib/query, each dynamic value in one trailing params object.
// ---------------------------------------------------------------------------

export interface IItemsListKeyParams {
  limit: number
  search?: string
}

export interface IItemsDetailKeyParams {
  id: string
}

export const ITEMS_QUERY_KEYS = {
  all: toQueryKey({ segments: [QueryKeySegmentEnum.ITEMS] }),
  detail: ({ id }: IItemsDetailKeyParams) =>
    toQueryKey({
      params: { id },
      segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.DETAIL]
    }),
  // An absent search is the empty one: the items service reads both alike.
  list: ({ limit, search = '' }: IItemsListKeyParams) =>
    toQueryKey({
      params: { limit, search },
      segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.LIST]
    })
}
