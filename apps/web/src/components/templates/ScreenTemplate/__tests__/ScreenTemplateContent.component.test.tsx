import { describe, expect, test } from 'vitest'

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
})
