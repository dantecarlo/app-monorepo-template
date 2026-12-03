import { describe, expect, test, vi } from 'vitest'

import { InfoTemplateFooter } from '@/components/templates/InfoTemplate/InfoTemplateFooter.component'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

describe('InfoTemplateFooter', () => {
  test('docks its primary action over its meta line', () => {
    const onRate = vi.fn()
    renderWithIntl({
      ui: (
        <InfoTemplateFooter
          meta="Version 1.2.3"
          primaryAction={{ label: 'Rate', onPress: onRate }}
        />
      )
    })
    const footer = screen.getByRole('contentinfo')

    expect(footer.textContent).toBe('RateVersion 1.2.3')
    fireEvent.click(screen.getByRole('button', { name: 'Rate' }))
    expect(onRate).toHaveBeenCalledOnce()
  })

  test('renders only its meta line when it has no action', () => {
    renderWithIntl({ ui: <InfoTemplateFooter meta="Version 1.2.3" /> })

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('Version 1.2.3')).toBeTruthy()
  })
})
