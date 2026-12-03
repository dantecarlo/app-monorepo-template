import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test } from 'vitest'

import { ScreenTemplateList } from '@/components/templates/ScreenTemplate/ScreenTemplateList.component'
import { renderWithIntl } from '@/test/intl.helper'
import { screen } from '@/test/test.helper'

describe('ScreenTemplateList', () => {
  test('renders its header and its items in the main region', () => {
    renderWithIntl({
      ui: (
        <ScreenTemplateList
          header={<input aria-label="Search" />}
          items={['First item', 'Second item']}
          keyOf={(item) => item}
          renderItem={(item) => <p>{item}</p>}
          state={{ status: DataStatusEnum.READY }}
        />
      )
    })
    const main = screen.getByRole('main')

    expect(
      main.contains(screen.getByRole('textbox', { name: 'Search' }))
    ).toBe(true)
    expect(main.contains(screen.getByText('First item'))).toBe(true)
    expect(main.contains(screen.getByText('Second item'))).toBe(true)
  })
})
