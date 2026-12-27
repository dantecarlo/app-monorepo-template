import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: ({ key }: { key: string }) => key
  })
}))

const onValueChange = vi.fn()
const themeState = { isLight: false }

vi.mock('@/components/ui/ThemeToggle/useThemeToggle.hook', () => ({
  useThemeToggle: () => ({ isLight: themeState.isLight, onValueChange })
}))

import { ThemeToggle } from '@/components/ui/ThemeToggle/ThemeToggle.component'

describe('ThemeToggle', () => {
  test('renders a switch reflecting the dark theme as off', () => {
    themeState.isLight = false
    render(<ThemeToggle />)
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe(
      'false'
    )
  })

  test('renders the switch as on when the theme is light', () => {
    themeState.isLight = true
    render(<ThemeToggle />)
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe(
      'true'
    )
  })

  test('uses the provided accessibility label', () => {
    themeState.isLight = false
    render(<ThemeToggle accessibilityLabel="Theme" />)
    expect(screen.getByLabelText('Theme')).toBeTruthy()
  })
})
