import React from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.component'
import { useToastStore } from '@/stores/toast.store'
import { withCopy } from '@/test/intl.helper'
import { MOCK_ITEM_DTOS } from '@/test/mocks/items.mock'
import { createQueryWrapper } from '@/test/query.helper'
import { fireEvent, render, screen, waitFor } from '@/test/test.helper'

const { mockGetItems } = vi.hoisted(() => ({
  mockGetItems: vi.fn()
}))

vi.mock(
  '@/screens/ItemsDashboard/services/Items',
  async (importActual) => {
    const actual =
      await importActual<
        typeof import('@/screens/ItemsDashboard/services/Items')
      >()
    return { ...actual, getItems: mockGetItems }
  }
)

import { ItemsDashboardScreen } from '@/screens/ItemsDashboard/ItemsDashboard.screen'

const messages = {
  app: {
    name: 'Acme'
  },
  components: {
    emptyState: {
      message: 'There is nothing here yet.',
      title: 'No results'
    },
    errorState: {
      message: 'Something went wrong. Please try again.',
      retry: 'Try again',
      title: 'An error occurred'
    }
  },
  items: {
    dashboard: {
      listEmpty: 'No items found.',
      listResults: '{count} results',
      listTitle: 'Items',
      nav: {
        ariaLabel: 'Main navigation',
        home: 'Home',
        items: 'Items',
        search: 'Search',
        settings: 'Settings'
      },
      searchLabel: 'Search items',
      searchPlaceholder: 'Search items…',
      settingsLabel: 'Settings',
      statsActive: 'active',
      statsLive: 'Live',
      statsOverview: 'Overview',
      statsTotalItems: 'total items',
      statsUpdated: 'updated just now',
      title: 'Dashboard',
      viewAll: 'View all items',
      welcomeBack: 'Welcome back'
    }
  }
}

const createWrapper = () => {
  const QueryWrapper = createQueryWrapper()
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryWrapper>
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        {children}
      </AppI18nProvider>
    </QueryWrapper>
  )
  return Wrapper
}

describe('ItemsDashboardScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    useToastStore.getState().clear()
  })

  test('renders the dashboard header', async () => {
    mockGetItems.mockResolvedValue(MOCK_ITEM_DTOS)
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })
    expect(screen.getByText('Welcome back')).toBeInTheDocument()
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  test('renders the nav bar', async () => {
    mockGetItems.mockResolvedValue(MOCK_ITEM_DTOS)
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' })
    ).toBeInTheDocument()
  })

  test('shows loading skeletons while fetching', () => {
    mockGetItems.mockReturnValue(new Promise(() => {}))
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
  })

  test('renders item list after loading', async () => {
    mockGetItems.mockResolvedValue(MOCK_ITEM_DTOS)
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })
    await waitFor(() =>
      expect(
        screen.getByText('Improve onboarding flow')
      ).toBeInTheDocument()
    )
  })

  test('renders the view all button', async () => {
    mockGetItems.mockResolvedValue(MOCK_ITEM_DTOS)
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })
    expect(
      screen.getByRole('button', { name: 'View all items' })
    ).toBeInTheDocument()
  })

  test('shows empty-state message when items query returns an empty array', async () => {
    mockGetItems.mockResolvedValue([])
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })
    await waitFor(() =>
      expect(screen.getByText('No items found.')).toBeInTheDocument()
    )
  })

  test('shows the error state and queues no toast when the items query fails', async () => {
    mockGetItems.mockRejectedValue(new Error('items down'))
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('An error occurred')
    expect(screen.queryByText('No items found.')).not.toBeInTheDocument()
    expect(useToastStore.getState().toasts).toEqual([])
  })

  test('shows no total on the stats card when the items query fails', async () => {
    mockGetItems.mockRejectedValue(new Error('items down'))
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })

    await screen.findByRole('alert')
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
    expect(screen.queryByText('total items')).not.toBeInTheDocument()
    expect(screen.queryByText(/active/)).not.toBeInTheDocument()
  })

  test('loads the items again when Try again is pressed after a failure', async () => {
    mockGetItems.mockRejectedValueOnce(new Error('items down'))
    mockGetItems.mockResolvedValueOnce(MOCK_ITEM_DTOS)
    render(<ItemsDashboardScreen />, { wrapper: createWrapper() })

    fireEvent.click(
      await screen.findByRole('button', { name: 'Try again' })
    )

    expect(
      await screen.findByText('Improve onboarding flow')
    ).toBeInTheDocument()
    expect(mockGetItems).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
