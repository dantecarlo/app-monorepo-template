import { describe, expect, test } from 'vitest'

import { AboutScreen } from '@/screens/About'
import { renderWithI18n } from '@/test/i18n.helper'
import { screen } from '@/test/test.helper'

describe('AboutScreen (mobile)', () => {
  test('renders the app section on the info template', () => {
    renderWithI18n({ ui: <AboutScreen /> })

    const headers = screen.getAllByRole('header')
    // The app name is App too: one of the two is the section heading.
    expect(
      screen.getAllByText('App').some((node) => headers.includes(node))
    ).toBe(true)
    expect(screen.getByText('Name')).toBeTruthy()
    expect(screen.getByText('Language')).toBeTruthy()
  })
})
