import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test } from 'vitest'

import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.component'
import { StatsCard } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.component'
import { withCopy } from '@/test/intl.helper'
import { render, screen } from '@/test/test.helper'

const messages = {
  items: {
    dashboard: {
      statsActive: 'active',
      statsLive: 'Live',
      statsOverview: 'Overview',
      statsTotalItems: 'total items',
      statsUnavailable: 'Counts unavailable',
      statsUpdated: 'updated just now'
    }
  }
}

describe('StatsCard', () => {
  test('renders stats when not loading', () => {
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <StatsCard
          activeCount={3}
          state={{ status: DataStatusEnum.READY }}
          totalCount={10}
        />
      </AppI18nProvider>
    )
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('total items')).toBeInTheDocument()
  })

  test("shows the project's skeleton in place of its counts while loading", () => {
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <StatsCard
          activeCount={0}
          state={{ status: DataStatusEnum.LOADING }}
          totalCount={0}
        />
      </AppI18nProvider>
    )
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
    expect(screen.queryByText('total items')).not.toBeInTheDocument()
  })

  test('shows no total and no active count when the items failed to load', () => {
    render(
      <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
        <StatsCard
          activeCount={0}
          state={{ status: DataStatusEnum.ERROR }}
          totalCount={0}
        />
      </AppI18nProvider>
    )
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('Live')).toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
    expect(screen.queryByText('total items')).not.toBeInTheDocument()
    expect(screen.queryByText(/active/)).not.toBeInTheDocument()
    expect(screen.queryByText(/updated just now/)).not.toBeInTheDocument()
    expect(screen.getByText('Counts unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
