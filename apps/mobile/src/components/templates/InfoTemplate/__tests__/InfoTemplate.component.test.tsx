import type { InfoTemplateSectionType } from '@app/ui-contracts'
import { InfoSectionKindEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { InfoTemplate } from '@/components/templates/InfoTemplate'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen } from '@/test/test.helper'

const HERO = { description: 'One contract, two apps.', title: 'App' }

const SECTIONS: InfoTemplateSectionType[] = [
  {
    id: 'version',
    kind: InfoSectionKindEnum.ROWS,
    rows: [{ label: 'Build', value: '1.2.3' }],
    title: 'Version'
  },
  {
    id: 'inside',
    items: ['A web app', 'A mobile app'],
    kind: InfoSectionKindEnum.BULLETS,
    title: 'Inside'
  },
  {
    body: 'Made to be extended.',
    id: 'note',
    kind: InfoSectionKindEnum.TEXT
  }
]

const linksTo = ({ onPress }: { onPress: () => void }) => ({
  id: 'more',
  kind: InfoSectionKindEnum.LINKS as const,
  links: [{ id: 'privacy', label: 'Privacy', onPress }],
  title: 'More'
})

describe('InfoTemplate (mobile)', () => {
  test('renders the hero and each kind of section', () => {
    renderWithI18n({
      ui: (
        <InfoTemplate
          backLabel="Back"
          footer={{ meta: 'Version 1.2.3' }}
          hero={HERO}
          sections={SECTIONS}
          title="About"
        />
      )
    })

    const headers = screen.getAllByRole('header')
    expect(headers).toContain(screen.getByText('App'))
    expect(screen.getByText('One contract, two apps.')).toBeTruthy()
    expect(headers).toContain(screen.getByText('Version'))
    expect(screen.getByText('Build')).toBeTruthy()
    expect(screen.getByText('1.2.3')).toBeTruthy()
    expect(screen.getByText('A web app')).toBeTruthy()
    expect(screen.getByText('A mobile app')).toBeTruthy()
    expect(screen.getByText('Made to be extended.')).toBeTruthy()
    expect(screen.getByText('Version 1.2.3')).toBeTruthy()
  })

  test('a link of a links section calls its handler', () => {
    const onPrivacy = vi.fn()
    renderWithI18n({
      ui: (
        <InfoTemplate
          backLabel="Back"
          sections={[...SECTIONS, linksTo({ onPress: onPrivacy })]}
          title="About"
        />
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Privacy' }))
    expect(onPrivacy).toHaveBeenCalledOnce()
  })

  test("goes back from its header and offers its footer's primary action", () => {
    const onBack = vi.fn()
    const onRate = vi.fn()
    renderWithI18n({
      ui: (
        <InfoTemplate
          backLabel="Back"
          footer={{ primaryAction: { label: 'Rate', onPress: onRate } }}
          onBack={onBack}
          sections={SECTIONS}
          title="About"
        />
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rate' }))
    expect(onBack).toHaveBeenCalledOnce()
    expect(onRate).toHaveBeenCalledOnce()
  })
})
