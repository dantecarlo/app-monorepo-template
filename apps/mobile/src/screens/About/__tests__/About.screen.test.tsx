import { describe, expect, test } from 'vitest'

import { AboutScreen } from '@/screens/About'
import { renderWithI18n } from '@/test/i18n.helper'
import { screen } from '@/test/test.helper'

describe('AboutScreen (mobile)', () => {
  test('renders its hero, its sections and its footer on the info template', () => {
    renderWithI18n({ ui: <AboutScreen /> })

    const headers = screen.getAllByRole('header')
    expect(headers).toContain(screen.getByText('About'))
    expect(headers).toContain(screen.getByText("What's inside"))
    expect(screen.getByText('Name')).toBeTruthy()
    expect(screen.getByText('Language')).toBeTruthy()
    expect(screen.getByText('An Expo mobile app')).toBeTruthy()
    expect(
      screen.getByText('Built on the app monorepo template')
    ).toBeTruthy()
  })
})
