import type { DataStateType } from '@app/ui-contracts'
import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import type { IItemViewModel } from '@/screens/ItemsDashboard/models/Item.type'
import { ItemAgeUnitEnum } from '@/screens/ItemsDashboard/services/Items/items.constant'
import { fireEvent, render, screen, within } from '@/test/test.helper'

// Writes the count a message receives before its key, as the catalogs'
// "{count} results" does, so a test sees how often the count shows.
vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: (...[key, values]: [string, { count?: number }?]) =>
      values?.count === undefined ? key : `${values.count} ${key}`
  })
}))

vi.mock('@/components/ui/GlassCard', () => ({
  GlassCard: ({ children }: { children?: unknown }) => children
}))

// The test renderer draws no text input: the search box stands as its label.
vi.mock('@/components/ui/SearchBar', () => ({
  SearchBar: ({ accessibilityLabel }: { accessibilityLabel: string }) =>
    accessibilityLabel
}))

vi.mock('@/screens/ItemsDashboard/components/ItemCard', () => ({
  ItemCard: ({ item }: { item: IItemViewModel }) => item.title
}))

import { ItemsListCard } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component'

// The mobile tests run without the DOM lib: this is the part of a rendered
// host element they read.
interface IHostText {
  textContent: string | null
}

const ITEM = {
  age: { count: 1, unit: ItemAgeUnitEnum.HOURS },
  authorInitials: 'AB',
  authorLabel: 'Author A',
  category: 'cat',
  createdAt: new Date('2024-01-01'),
  description: 'desc',
  status: 'active' as const
}

const ITEMS: IItemViewModel[] = [
  { ...ITEM, id: '1', title: 'Item 1' },
  { ...ITEM, id: '2', title: 'Item 2' }
]

const renderCard = ({
  items = [],
  state
}: {
  items?: IItemViewModel[]
  state: DataStateType
}) =>
  render(
    <ItemsListCard
      items={items}
      onSearchChange={() => undefined}
      search=""
      state={state}
    />
  )

describe('ItemsListCard (mobile)', () => {
  test('shows the activity indicator and an ellipsis while loading', () => {
    renderCard({ state: { status: DataStatusEnum.LOADING } })

    expect(screen.getByLabelText('common.loading')).toBeTruthy()
    expect(screen.getByText('…')).toBeTruthy()
  })

  test("shows the project's empty state when no item matches", () => {
    renderCard({ state: { status: DataStatusEnum.EMPTY } })

    expect(screen.getByText('components.emptyState.title')).toBeTruthy()
    expect(screen.getByText('components.emptyState.message')).toBeTruthy()
  })

  test('renders one item card per item, in order, under the count caption', () => {
    const { container } = renderCard({
      items: ITEMS,
      state: { status: DataStatusEnum.READY }
    })
    const text = (container as unknown as IHostText).textContent ?? ''

    expect(text.indexOf('2 items.dashboard.listResults')).toBeLessThan(
      text.indexOf('Item 1')
    )
    expect(text.indexOf('Item 1')).toBeLessThan(text.indexOf('Item 2'))
  })

  test('shows the result count once', () => {
    renderCard({ items: ITEMS, state: { status: DataStatusEnum.READY } })

    expect(screen.getByText('2 items.dashboard.listResults')).toBeTruthy()
  })

  test('shows the error state with a retry when the items failed to load', () => {
    const onRetry = vi.fn()
    renderCard({ state: { onRetry, status: DataStatusEnum.ERROR } })

    const alert = within(screen.getByRole('alert'))
    expect(alert.getByText('components.errorState.title')).toBeTruthy()
    expect(screen.queryByText('components.emptyState.title')).toBeNull()

    fireEvent.click(
      screen.getByRole('button', { name: 'components.errorState.retry' })
    )

    expect(onRetry).toHaveBeenCalledOnce()
  })

  test('shows the error state and no result count when the items failed to load', () => {
    renderCard({ state: { status: DataStatusEnum.ERROR } })

    const alert = within(screen.getByRole('alert'))
    expect(alert.getByText('components.errorState.title')).toBeTruthy()
    expect(screen.getByText('items.dashboard.listTitle')).toBeTruthy()
    expect(screen.queryByText(/listResults/)).toBeNull()
  })

  test('keeps its title and search while its data state is an error', () => {
    renderCard({ state: { status: DataStatusEnum.ERROR } })

    expect(screen.getByText('items.dashboard.listTitle')).toBeTruthy()
    expect(screen.getByText('items.dashboard.searchLabel')).toBeTruthy()
    expect(screen.getByRole('alert')).toBeTruthy()
  })
})
