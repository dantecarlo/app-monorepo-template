import { describe, expect, test } from 'vitest'

import HomePage from '@/app/index'
import { ItemsDashboardScreen } from '@/screens/ItemsDashboard'

describe('HomePage (mobile)', () => {
  test('the index route renders one screen', () => {
    const page = HomePage()

    expect(page.type).toBe(ItemsDashboardScreen)
    expect(page.props).toEqual({})
  })
})
