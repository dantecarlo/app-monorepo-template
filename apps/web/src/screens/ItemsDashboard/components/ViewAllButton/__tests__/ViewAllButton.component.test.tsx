import { describe, expect, test } from 'vitest'

import { ViewAllButton } from '@/screens/ItemsDashboard/components/ViewAllButton'
import { renderWithIntl } from '@/test/intl.helper'
import { screen } from '@/test/test.helper'

describe('ViewAllButton', () => {
  test('renders its label as a button', () => {
    renderWithIntl({ ui: <ViewAllButton label="View all items" /> })
    expect(
      screen.getByRole('button', { name: 'View all items' })
    ).toBeTruthy()
  })
})
