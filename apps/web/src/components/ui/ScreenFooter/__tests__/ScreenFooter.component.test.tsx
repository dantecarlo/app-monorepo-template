import { describe, expect, test } from 'vitest'
import { axe } from 'vitest-axe'

import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'
import { render, screen } from '@/test/test.helper'

describe('ScreenFooter', () => {
  test('renders its children in a footer landmark', () => {
    render(
      <ScreenFooter>
        <button type="button">Continue</button>
      </ScreenFooter>
    )
    expect(screen.getByRole('contentinfo')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy()
  })

  test('has no accessibility violations', async () => {
    const { container } = render(
      <ScreenFooter>
        <button type="button">Continue</button>
      </ScreenFooter>
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
