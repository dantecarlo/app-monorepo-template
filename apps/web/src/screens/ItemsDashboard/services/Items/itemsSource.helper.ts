import type { IQueryAnswer } from '@app/core'

import type { IItemDto } from '@/screens/ItemsDashboard/models/Item.type'
import {
  DEFAULT_ITEMS_LIMIT,
  ITEM_FETCH_DELAY_MS,
  ITEMS_API_URL,
  LIST_FETCH_DELAY_MS,
  MOCK_HOURS_AGO,
  MS_PER_HOUR,
  NO_ITEMS
} from '@/screens/ItemsDashboard/services/Items/items.constant'
import type {
  IGetItemParams,
  IGetItemsParams
} from '@/screens/ItemsDashboard/services/Items/items.type'

// ---------------------------------------------------------------------------
// The items source: what the items services read, each answer shaped as a
// database client answers, { data, error }. This is the seam a project
// replaces with its own backend, such as a Supabase table query or RPC; the
// services above it stay one runner call each.
// ---------------------------------------------------------------------------

const NOW = new Date()
const t = (hoursAgo: number) =>
  new Date(NOW.getTime() - hoursAgo * MS_PER_HOUR).toISOString()

const MOCK_ITEMS: IItemDto[] = [
  {
    author_id: 'usr_1',
    author_name: 'Alice Brown',
    category: 'UX',
    created_at: t(MOCK_HOURS_AGO.ONE),
    description:
      'Streamline the first-run experience with a step-by-step wizard.',
    id: 'item_001',
    status: 'active',
    title: 'Improve onboarding flow',
    updated_at: t(MOCK_HOURS_AGO.HALF)
  },
  {
    author_id: 'usr_2',
    author_name: 'Bob Carter',
    category: 'Frontend',
    created_at: t(MOCK_HOURS_AGO.THREE),
    description:
      'Implement a system-aware theme toggle using CSS variables.',
    id: 'item_002',
    status: 'active',
    title: 'Add dark mode support',
    updated_at: t(MOCK_HOURS_AGO.TWO)
  },
  {
    author_id: 'usr_1',
    author_name: 'Alice Brown',
    category: 'DevOps',
    created_at: t(MOCK_HOURS_AGO.EIGHT),
    description:
      'GitHub Actions workflow for automated tests and deploys.',
    id: 'item_003',
    status: 'active',
    title: 'Set up CI/CD pipeline',
    updated_at: t(MOCK_HOURS_AGO.SIX)
  },
  {
    author_id: null,
    author_name: null,
    category: 'Architecture',
    created_at: t(MOCK_HOURS_AGO.TWO_DAYS),
    description: 'Move from Pages Router to Next.js App Router with RSC.',
    id: 'item_004',
    status: 'archived',
    title: 'Migrate to App Router',
    updated_at: t(MOCK_HOURS_AGO.ONE_DAY)
  },
  {
    author_id: 'usr_3',
    author_name: 'Carol Davis',
    category: 'Docs',
    created_at: t(MOCK_HOURS_AGO.THREE_DAYS),
    description: 'Document all public endpoints with OpenAPI 3.1 spec.',
    id: 'item_005',
    status: 'draft',
    title: 'Write API documentation',
    updated_at: t(MOCK_HOURS_AGO.THREE_DAYS)
  }
]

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
  if (search) params.set('search', search)

  const response = await fetch(`${ITEMS_API_URL}?${params.toString()}`)

  return response.ok
    ? { data: (await response.json()) as IItemDto[], error: null }
    : { data: NO_ITEMS, error: { status: response.status } }
}
