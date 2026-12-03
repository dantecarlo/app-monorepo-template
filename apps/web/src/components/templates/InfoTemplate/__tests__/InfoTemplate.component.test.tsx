import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { InfoTemplate } from '@/components/templates/InfoTemplate'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

const SECTIONS = [
  {
    id: 'version',
    rows: [{ label: 'Build', value: '1.2.3' }],
    title: 'Version'
  }
]

const renderInfo = () => {
  const onBack = vi.fn()
  const view = renderWithIntl({
    ui: (
      <InfoTemplate
        backLabel="Back"
        links={<a href="/terms">Terms</a>}
        onBack={onBack}
        sections={SECTIONS}
        title="About"
      />
    )
  })
  return { onBack, view }
}

describe('InfoTemplate', () => {
  test('renders each section with its label and value rows', () => {
    renderInfo()

    expect(screen.getByRole('heading', { name: 'Version' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Version' })).toBeTruthy()
    expect(screen.getByText('Build')).toBeTruthy()
    expect(screen.getByText('1.2.3')).toBeTruthy()
  })

  test('has no accessibility violations', async () => {
    const { view } = renderInfo()
    expect(await axe(view.container)).toHaveNoViolations()
  })

  test('renders the links after the sections and goes back', () => {
    const { onBack } = renderInfo()

    expect(screen.getByRole('link', { name: 'Terms' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalledOnce()
  })
})
