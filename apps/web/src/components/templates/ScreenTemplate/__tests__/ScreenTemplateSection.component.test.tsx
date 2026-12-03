import { describe, expect, test } from 'vitest'

import { ScreenSectionStatusEnum } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import { ScreenTemplateSection } from '@/components/templates/ScreenTemplate/ScreenTemplateSection.component'
import { renderWithIntl } from '@/test/intl.helper'
import { screen } from '@/test/test.helper'

describe('ScreenTemplateSection', () => {
  test('renders its children only once its state is ready', () => {
    const { rerender } = renderWithIntl({
      ui: (
        <ScreenTemplateSection
          state={{ status: ScreenSectionStatusEnum.LOADING }}
        >
          <p>Stats</p>
        </ScreenTemplateSection>
      )
    })
    expect(screen.queryByText('Stats')).toBeNull()

    rerender(
      <ScreenTemplateSection
        state={{ status: ScreenSectionStatusEnum.READY }}
      >
        <p>Stats</p>
      </ScreenTemplateSection>
    )
    expect(screen.getByText('Stats')).toBeTruthy()
  })
})
