import type { InfoTemplateSectionType } from '@app/ui-contracts'
import { InfoSectionKindEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { InfoTemplate } from '@/components/templates/InfoTemplate'
import { renderWithIntl } from '@/test/intl.helper'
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

const renderInfo = ({ onPrivacy = vi.fn() } = {}) => {
  const onBack = vi.fn()
  const sections: InfoTemplateSectionType[] = [
    ...SECTIONS,
    {
      id: 'more',
      kind: InfoSectionKindEnum.LINKS,
      links: [{ id: 'privacy', label: 'Privacy', onPress: onPrivacy }],
      title: 'More'
    }
  ]
  const view = renderWithIntl({
    ui: (
      <InfoTemplate
        backLabel="Back"
        footer={{ meta: 'Version 1.2.3' }}
        hero={HERO}
        onBack={onBack}
        sections={sections}
        title="About"
      />
    )
  })
  return { onBack, view }
}

describe('InfoTemplate', () => {
  test('renders the hero and each kind of section', () => {
    renderInfo()

    expect(screen.getByRole('heading', { name: 'App' })).toBeTruthy()
    expect(screen.getByText('One contract, two apps.')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Version' })).toBeTruthy()
    expect(screen.getByText('Build')).toBeTruthy()
    expect(screen.getByText('1.2.3')).toBeTruthy()
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent)
    ).toEqual(['A web app', 'A mobile app'])
    expect(screen.getByText('Made to be extended.')).toBeTruthy()
    expect(screen.getByText('Version 1.2.3')).toBeTruthy()
  })

  test('has no accessibility violations', async () => {
    const { view } = renderInfo()
    expect(await axe(view.container)).toHaveNoViolations()
  })

  test('a link of a links section calls its handler', () => {
    const onPrivacy = vi.fn()
    renderInfo({ onPrivacy })

    fireEvent.click(screen.getByRole('button', { name: 'Privacy' }))
    expect(onPrivacy).toHaveBeenCalledOnce()
  })

  test('goes back from its header', () => {
    const { onBack } = renderInfo()

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalledOnce()
  })

  test("offers its footer's primary action", () => {
    const onRate = vi.fn()
    renderWithIntl({
      ui: (
        <InfoTemplate
          backLabel="Back"
          footer={{ primaryAction: { label: 'Rate', onPress: onRate } }}
          sections={SECTIONS}
          title="About"
        />
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Rate' }))
    expect(onRate).toHaveBeenCalledOnce()
  })
})
