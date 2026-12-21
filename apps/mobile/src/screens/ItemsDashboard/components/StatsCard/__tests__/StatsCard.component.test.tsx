import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { render, screen } from '@/test/test.helper'

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: ({ key }: { key: string }) => key
  })
}))

vi.mock('@/components/ui/GlassCard', () => ({
  GlassCard: ({ children }: { children?: unknown }) => children
}))

import { StatsCard } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.component'

describe('StatsCard (mobile)', () => {
  test('shows the total and the active count once the items have loaded', () => {
    render(
      <StatsCard
        activeCount={3}
        state={{ status: DataStatusEnum.READY }}
        totalCount={10}
      />
    )

    expect(screen.getByText('10')).toBeTruthy()
    expect(
      screen.getByText('items.dashboard.statsTotalItems')
    ).toBeTruthy()
    expect(screen.getByText('3 items.dashboard.statsActive')).toBeTruthy()
    expect(screen.queryByLabelText('common.loading')).toBeNull()
  })

  test("shows the project's skeleton in place of its counts while loading", () => {
    render(
      <StatsCard
        activeCount={3}
        state={{ status: DataStatusEnum.LOADING }}
        totalCount={10}
      />
    )

    expect(screen.getByLabelText('common.loading')).toBeTruthy()
    expect(screen.getByText('items.dashboard.statsOverview')).toBeTruthy()
    expect(screen.queryByText('10')).toBeNull()
    expect(screen.queryByText(/statsActive/)).toBeNull()
  })

  test('shows no total and no active count when the items failed to load', () => {
    render(
      <StatsCard
        activeCount={0}
        state={{ status: DataStatusEnum.ERROR }}
        totalCount={0}
      />
    )

    expect(screen.getByText('items.dashboard.statsOverview')).toBeTruthy()
    expect(screen.getByText('items.dashboard.statsLive')).toBeTruthy()
    expect(
      screen.getByText('items.dashboard.statsUnavailable')
    ).toBeTruthy()
    expect(screen.queryByText('0')).toBeNull()
    expect(
      screen.queryByText('items.dashboard.statsTotalItems')
    ).toBeNull()
    expect(screen.queryByText(/statsActive/)).toBeNull()
    expect(screen.queryByText(/statsUpdated/)).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
