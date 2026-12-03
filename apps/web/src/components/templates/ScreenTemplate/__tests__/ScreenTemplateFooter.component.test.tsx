import { describe, expect, test } from 'vitest'

import { ScreenTemplateFooter } from '@/components/templates/ScreenTemplate/ScreenTemplateFooter.component'
import { render, screen } from '@/test/test.helper'

describe('ScreenTemplateFooter', () => {
  test('keeps its actions in the footer at the bottom of the screen', () => {
    render(
      <ScreenTemplateFooter>
        <button type="button">Save</button>
      </ScreenTemplateFooter>
    )
    const footer = screen.getByRole('contentinfo')

    expect(footer.textContent).toBe('Save')
    expect(footer.parentElement?.className).toContain('sticky')
  })
})
