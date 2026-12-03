import { Suspense } from 'react'
import { describe, expect, test } from 'vitest'

import { ItemsSummary } from '@/screens/ItemsDashboard/components/ItemsSummary'
import { renderWithIntl } from '@/test/intl.helper'
import { act, screen } from '@/test/test.helper'

const SUMMARY = {
  activeCount: 3,
  archivedCount: 1,
  draftCount: 2,
  totalCount: 6
}

describe('ItemsSummary', () => {
  test('renders each count of the summary it streams in', async () => {
    await act(async () =>
      renderWithIntl({
        ui: (
          <Suspense>
            <ItemsSummary summary={Promise.resolve(SUMMARY)} />
          </Suspense>
        )
      })
    )

    expect(screen.getByText('6')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('2')).toBeTruthy()
    expect(screen.getByText('1')).toBeTruthy()
  })
})
