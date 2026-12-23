import type { RunQueryErrorDescriptorType } from '@app/core'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'
import type {
  IItemDto,
  IItemsDetailKeyParams,
  IItemSeed,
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

// The query parameter the items endpoint filters by.
export const ITEMS_SEARCH_PARAM = 'search'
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

// The in-memory items; the source tells each timestamp as hours before it
// loads.
export const MOCK_ITEM_SEEDS: readonly IItemSeed[] = [
  {
    author_id: 'usr_1',
    author_name: 'Alice Brown',
    category: 'UX',
    createdHoursAgo: MOCK_HOURS_AGO.ONE,
    description:
      'Streamline the first-run experience with a step-by-step wizard.',
    id: 'item_001',
    status: 'active',
    title: 'Improve onboarding flow',
    updatedHoursAgo: MOCK_HOURS_AGO.HALF
  },
  {
    author_id: 'usr_2',
    author_name: 'Bob Carter',
    category: 'Frontend',
    createdHoursAgo: MOCK_HOURS_AGO.THREE,
    description:
      'Implement a system-aware theme toggle using CSS variables.',
    id: 'item_002',
    status: 'active',
    title: 'Add dark mode support',
    updatedHoursAgo: MOCK_HOURS_AGO.TWO
  },
  {
    author_id: 'usr_1',
    author_name: 'Alice Brown',
    category: 'DevOps',
    createdHoursAgo: MOCK_HOURS_AGO.EIGHT,
    description:
      'GitHub Actions workflow for automated tests and deploys.',
    id: 'item_003',
    status: 'active',
    title: 'Set up CI/CD pipeline',
    updatedHoursAgo: MOCK_HOURS_AGO.SIX
  },
  {
    author_id: null,
    author_name: null,
    category: 'Architecture',
    createdHoursAgo: MOCK_HOURS_AGO.TWO_DAYS,
    description: 'Move from Pages Router to Next.js App Router with RSC.',
    id: 'item_004',
    status: 'archived',
    title: 'Migrate to App Router',
    updatedHoursAgo: MOCK_HOURS_AGO.ONE_DAY
  },
  {
    author_id: 'usr_3',
    author_name: 'Carol Davis',
    category: 'Docs',
    createdHoursAgo: MOCK_HOURS_AGO.THREE_DAYS,
    description: 'Document all public endpoints with OpenAPI 3.1 spec.',
    id: 'item_005',
    status: 'draft',
    title: 'Write API documentation',
    updatedHoursAgo: MOCK_HOURS_AGO.THREE_DAYS
  }
]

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
