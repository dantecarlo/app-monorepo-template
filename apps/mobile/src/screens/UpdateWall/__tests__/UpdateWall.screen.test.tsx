import { describe, expect, test, vi } from 'vitest'

const { mockUpdate } = vi.hoisted(() => ({ mockUpdate: vi.fn() }))

vi.mock('@/screens/UpdateWall/hooks/useUpdateWall.hook', () => ({
  useUpdateWall: () => ({ onUpdate: mockUpdate })
}))

import { UpdateWallScreen } from '@/screens/UpdateWall'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen } from '@/test/test.helper'

describe('UpdateWallScreen (mobile)', () => {
  test('blocks the app with its one update action', () => {
    renderWithI18n({ ui: <UpdateWallScreen /> })

    expect(screen.getByRole('header')).toBe(
      screen.getByText('Update required')
    )
    fireEvent.click(screen.getByRole('button', { name: 'Update' }))
    expect(mockUpdate).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
