import { describe, expect, test, vi } from 'vitest'

import { InfoTemplate } from '@/components/templates/InfoTemplate'
import { Text } from '@/components/ui/Text/Text.component'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen } from '@/test/test.helper'

const SECTIONS = [
  {
    id: 'version',
    rows: [{ label: 'Build', value: '1.2.3' }],
    title: 'Version'
  }
]

describe('InfoTemplate (mobile)', () => {
  test('renders each section with its label and value rows', () => {
    renderWithI18n({
      ui: (
        <InfoTemplate backLabel="Back" sections={SECTIONS} title="About" />
      )
    })

    expect(screen.getAllByRole('header')).toContain(
      screen.getByText('Version')
    )
    expect(screen.getByText('Build')).toBeTruthy()
    expect(screen.getByText('1.2.3')).toBeTruthy()
  })

  test('renders the links after the sections and goes back', () => {
    const onBack = vi.fn()
    renderWithI18n({
      ui: (
        <InfoTemplate
          backLabel="Back"
          links={<Text>Terms</Text>}
          onBack={onBack}
          sections={SECTIONS}
          title="About"
        />
      )
    })

    expect(screen.getByText('Terms')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalledOnce()
  })
})
