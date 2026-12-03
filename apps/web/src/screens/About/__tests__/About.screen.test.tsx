import { describe, expect, test, vi } from 'vitest'

const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }))

vi.mock('@/lib/routing', async () =>
  (await import('@/test/routing.helper')).createRoutingDouble({
    router: { push: mockPush }
  })
)

import { AboutScreen } from '@/screens/About'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

describe('AboutScreen', () => {
  test('renders its hero, its sections and its footer on the info template', () => {
    renderWithIntl({ ui: <AboutScreen /> })

    expect(screen.getByRole('heading', { name: 'About' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'App' })).toBeTruthy()
    expect(screen.getByText('Name')).toBeTruthy()
    expect(screen.getByText('Language')).toBeTruthy()
    expect(
      screen.getByRole('region', { name: "What's inside" })
    ).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(
      screen.getByText('Built on the app monorepo template')
    ).toBeTruthy()
  })

  test('leads home from its link', () => {
    renderWithIntl({ ui: <AboutScreen /> })

    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    expect(mockPush).toHaveBeenCalledWith('/')
  })
})
