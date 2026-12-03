import { describe, expect, test, vi } from 'vitest'

import { ScreenTemplateHeader } from '@/components/templates/ScreenTemplate/ScreenTemplateHeader.component'
import { fireEvent, render, screen } from '@/test/test.helper'

describe('ScreenTemplateHeader', () => {
  test('renders the header it is given, flat while the page is at its top', () => {
    const onBack = vi.fn()
    render(
      <ScreenTemplateHeader
        backLabel="Back"
        onBack={onBack}
        title="Items"
      />
    )

    expect(screen.getByRole('banner').className).not.toContain(
      'shadow-card'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalledOnce()
  })
})
