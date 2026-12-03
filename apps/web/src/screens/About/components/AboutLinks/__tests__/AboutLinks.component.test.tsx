import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { AboutLinks } from '@/screens/About/components/AboutLinks'
import { fireEvent, render, screen } from '@/test/test.helper'

describe('AboutLinks', () => {
  test('leads home when its link is pressed', () => {
    const onHome = vi.fn()
    render(<AboutLinks homeLabel="Home" onHome={onHome} title="More" />)

    expect(screen.getByRole('navigation', { name: 'More' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    expect(onHome).toHaveBeenCalledOnce()
  })

  test('has no accessibility violations', async () => {
    const { container } = render(
      <AboutLinks homeLabel="Home" onHome={vi.fn()} title="More" />
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
