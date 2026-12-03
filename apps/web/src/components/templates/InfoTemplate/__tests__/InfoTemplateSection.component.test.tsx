import { InfoSectionKindEnum } from '@app/ui-contracts'
import { describe, expect, test } from 'vitest'

import { InfoTemplateSection } from '@/components/templates/InfoTemplate/InfoTemplateSection.component'
import { render, screen } from '@/test/test.helper'

describe('InfoTemplateSection', () => {
  test('is a region named by its heading', () => {
    render(
      <InfoTemplateSection
        section={{
          body: 'Made to be extended.',
          id: 'note',
          kind: InfoSectionKindEnum.TEXT,
          title: 'Note'
        }}
      />
    )
    const region = screen.getByRole('region', { name: 'Note' })

    expect(
      region.contains(screen.getByRole('heading', { name: 'Note' }))
    ).toBe(true)
    expect(region.contains(screen.getByText('Made to be extended.'))).toBe(
      true
    )
  })

  test('renders its body alone when it has no title', () => {
    render(
      <InfoTemplateSection
        section={{
          body: 'Made to be extended.',
          id: 'note',
          kind: InfoSectionKindEnum.TEXT
        }}
      />
    )

    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.queryByRole('region')).toBeNull()
    expect(screen.getByText('Made to be extended.')).toBeTruthy()
  })
})
