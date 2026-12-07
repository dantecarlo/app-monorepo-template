import type { ReactElement } from 'react'
import { describe, expect, test, vi } from 'vitest'

const { summaryLoad } = vi.hoisted(() => ({
  summaryLoad: Promise.resolve({
    activeCount: 0,
    archivedCount: 0,
    draftCount: 0,
    totalCount: 0
  })
}))

vi.mock('@/services/Items/itemsSummary.service', () => ({
  getItemsSummary: vi.fn(() => summaryLoad)
}))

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

  test('the home route hands the summary part the load of the summary service', () => {
    const page = HomePage()
    const summary = page.props.summary as ReactElement<{
      children: ReactElement<{ summary: unknown }>
    }>

    expect(summary.props.children.props.summary).toBe(summaryLoad)
  })
})
