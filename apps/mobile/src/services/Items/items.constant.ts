import type { RunQueryErrorDescriptorType } from '@app/core'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'
import type {
  IItemsDetailKeyParams,
  IItemsListKeyParams
} from '@/services/Items/items.type'

// Where an item stands in its life; the type file derives its union.
export const ITEM_STATUS = {
  ACTIVE: 'active',
  ARCHIVED: 'archived',
  DRAFT: 'draft'
} as const

// The initials of an item whose author has no name.
export const UNKNOWN_AUTHOR_INITIALS = '?'

// ---------------------------------------------------------------------------
// Time units — used by the relative-time adapter.
// ---------------------------------------------------------------------------

export const HOURS_PER_DAY = 24
export const MINUTES_PER_HOUR = 60
export const MS_PER_HOUR = 3_600_000
export const MS_PER_MINUTE = 60_000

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

export const itemsQueryKeys = {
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
