import { DEFAULT_LANGUAGE, resources } from '@app/i18n'
import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.component'
import { ItemsListCard } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component'
import type { IItemViewModel } from '@/screens/ItemsDashboard/models/Item.type'
import { ItemAgeUnitEnum } from '@/screens/ItemsDashboard/services/Items/items.constant'
import { withCopy } from '@/test/intl.helper'
import { fireEvent, render, screen } from '@/test/test.helper'

const messages = {
  components: {
    emptyState: {
      message: 'There is nothing here yet.',
      title: 'No results'
    },
    errorState:
      resources[DEFAULT_LANGUAGE].translation.components.errorState
  },
  items: {
    age: resources[DEFAULT_LANGUAGE].translation.items.age,
    dashboard: {
      listEmpty: 'No items found.',
      listResults: '{count} results',
      listTitle: 'Items',
      searchLabel: 'Search items',
      searchPlaceholder: 'Search items…'
    },
    status: resources[DEFAULT_LANGUAGE].translation.items.status
  }
}

const makeItem = (id: string): IItemViewModel => ({
  age: { count: 2, unit: ItemAgeUnitEnum.HOURS },
  authorInitials: 'AB',
  authorLabel: 'Alice Brown',
  category: 'UX',
  createdAt: new Date('2026-06-22T10:00:00.000Z'),
  description: 'A description',
  id,
  status: 'active',
  title: `Item ${id}`
})

describe('ItemsListCard', () => {
  test('renders the list title and item count', () => {
    const items = [makeItem('1'), makeItem('2')]
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <ItemsListCard
          items={items}
          onSearchChange={() => {}}
          search=""
          state={{ status: DataStatusEnum.READY }}
        />
      </AppI18nProvider>
    )
    expect(screen.getByText('Items')).toBeInTheDocument()
    expect(screen.getByText('2 results')).toBeInTheDocument()
  })

  test('renders empty state when items list is empty', () => {
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <ItemsListCard
          items={[]}
          onSearchChange={() => {}}
          search=""
          state={{ status: DataStatusEnum.EMPTY }}
        />
      </AppI18nProvider>
    )
    expect(screen.getByText('No items found.')).toBeInTheDocument()
  })

  test('shows the error state and no result count when the items failed to load', () => {
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <ItemsListCard
          items={[]}
          onSearchChange={() => {}}
          search=""
          state={{ status: DataStatusEnum.ERROR }}
        />
      </AppI18nProvider>
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      messages.components.errorState.title
    )
    expect(screen.getByText('Items')).toBeInTheDocument()
    expect(screen.queryByText('0 results')).not.toBeInTheDocument()
    expect(screen.queryByText(/results/)).not.toBeInTheDocument()
  })

  test('renders skeleton rows when loading', () => {
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <ItemsListCard
          items={[]}
          onSearchChange={() => {}}
          search=""
          state={{ status: DataStatusEnum.LOADING }}
        />
      </AppI18nProvider>
    )
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
  })

  test('renders the search bar', () => {
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <ItemsListCard
          items={[]}
          onSearchChange={() => {}}
          search=""
          state={{ status: DataStatusEnum.READY }}
        />
      </AppI18nProvider>
    )
    expect(
      screen.getByRole('searchbox', { name: 'Search items' })
    ).toBeInTheDocument()
  })

  test('keeps its title and search while its data state is an error', () => {
    const onRetry = vi.fn()
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <ItemsListCard
          items={[]}
          onSearchChange={() => {}}
          search=""
          state={{ onRetry, status: DataStatusEnum.ERROR }}
        />
      </AppI18nProvider>
    )

    expect(screen.getByText('Items')).toBeInTheDocument()
    expect(
      screen.getByRole('searchbox', { name: 'Search items' })
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', {
        name: messages.components.errorState.retry
      })
    )
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
