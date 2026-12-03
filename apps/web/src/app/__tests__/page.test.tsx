import type { ReactElement } from 'react'
import { describe, expect, test, vi } from 'vitest'

vi.mock(
  '@/screens/ItemsDashboard/components/ItemsSummary/loadItemsSummary.service',
  () => ({ loadItemsSummary: vi.fn(async () => ({})) })
)

import HomePage from '@/app/page'
import { ItemsDashboardScreen } from '@/screens/ItemsDashboard'
import { ItemsSummary } from '@/screens/ItemsDashboard/components/ItemsSummary'

describe('HomePage', () => {
  test('the home route renders one screen with the summary as its part', () => {
    const page = HomePage()
    const summary = page.props.summary as ReactElement<{
      children: ReactElement
    }>

    expect(page.type).toBe(ItemsDashboardScreen)
    expect(summary.props.children.type).toBe(ItemsSummary)
  })
})
