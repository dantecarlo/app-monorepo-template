import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { IconButton } from '@/components/ui/IconButton/IconButton.component'

describe('IconButton', () => {
  test('renders a button with aria-label', () => {
    render(<IconButton accessibilityLabel="Close" name="close" />)
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy()
  })

  test('applies glass variant class by default', () => {
    const { container } = render(
      <IconButton accessibilityLabel="Search" name="search" />
    )
    const button = container.querySelector('button')
    expect(button?.className).toContain('glass-card')
  })

  test('applies accent variant class', () => {
    const { container } = render(
      <IconButton
        accessibilityLabel="Settings"
        name="settings"
        variant="accent"
      />
    )
    const button = container.querySelector('button')
    expect(button?.className).toContain('bg-accent')
  })

  test('tells what it opens, describes and toggles, and can be disabled', () => {
    render(
      <IconButton
        accessibilityLabel="Filters"
        aria-controls="menu"
        aria-describedby="hint"
        aria-expanded
        aria-haspopup="menu"
        aria-pressed={false}
        disabled
        name="filter"
      />
    )
    const button = screen.getByRole('button', { name: 'Filters' })

    expect(button).toHaveAttribute('aria-controls', 'menu')
    expect(button).toHaveAttribute('aria-describedby', 'hint')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button).toBeDisabled()
  })

  test('is exported as a function', () => {
    expect(typeof IconButton).toBe('function')
  })
})
