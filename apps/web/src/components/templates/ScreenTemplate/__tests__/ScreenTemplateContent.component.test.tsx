import { describe, expect, test } from 'vitest'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import { ScreenTemplateContent } from '@/components/templates/ScreenTemplate/ScreenTemplateContent.component'
import { render, screen } from '@/test/test.helper'

describe('ScreenTemplateContent', () => {
  test('places its children in the main landmark', () => {
    render(
      <ScreenTemplateContent>
        <p>Body</p>
      </ScreenTemplateContent>
    )
    expect(screen.getByRole('main').textContent).toBe('Body')
  })

  test('leaves room for a docked nav only when asked', () => {
    const { rerender } = render(
      <ScreenTemplateContent>
        <p>Body</p>
      </ScreenTemplateContent>
    )
    expect(screen.getByRole('main').className).toBe(
      SCREEN_TEMPLATE.CONTENT
    )

    rerender(
      <ScreenTemplateContent dockClearance>
        <p>Body</p>
      </ScreenTemplateContent>
    )
    expect(screen.getByRole('main').className).toBe(
      SCREEN_TEMPLATE.CONTENT_DOCKED
    )
  })
})
