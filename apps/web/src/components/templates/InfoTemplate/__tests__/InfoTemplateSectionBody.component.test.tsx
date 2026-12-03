import { InfoSectionKindEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { InfoTemplateSectionBody } from '@/components/templates/InfoTemplate/InfoTemplateSectionBody.component'
import { fireEvent, render, screen } from '@/test/test.helper'

describe('InfoTemplateSectionBody', () => {
  test('renders rows as label and value', () => {
    render(
      <InfoTemplateSectionBody
        section={{
          id: 'version',
          kind: InfoSectionKindEnum.ROWS,
          rows: [{ label: 'Build', value: '1.2.3' }]
        }}
      />
    )

    expect(screen.getByText('Build')).toBeTruthy()
    expect(screen.getByText('1.2.3')).toBeTruthy()
  })

  test('renders bullets as one list', () => {
    render(
      <InfoTemplateSectionBody
        section={{
          id: 'inside',
          items: ['A web app', 'A mobile app'],
          kind: InfoSectionKindEnum.BULLETS
        }}
      />
    )

    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent)
    ).toEqual(['A web app', 'A mobile app'])
  })

  test('renders links as buttons that call their handlers', () => {
    const onPrivacy = vi.fn()
    render(
      <InfoTemplateSectionBody
        section={{
          id: 'more',
          kind: InfoSectionKindEnum.LINKS,
          links: [{ id: 'privacy', label: 'Privacy', onPress: onPrivacy }]
        }}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Privacy' }))
    expect(onPrivacy).toHaveBeenCalledOnce()
  })

  test('renders text as a paragraph', () => {
    render(
      <InfoTemplateSectionBody
        section={{
          body: 'Made to be extended.',
          id: 'note',
          kind: InfoSectionKindEnum.TEXT
        }}
      />
    )

    expect(screen.getByText('Made to be extended.').tagName).toBe('P')
  })
})
