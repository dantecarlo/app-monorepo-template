import { describe, expect, test, vi } from 'vitest'

const { mockUpdate } = vi.hoisted(() => ({ mockUpdate: vi.fn() }))

vi.mock('@/screens/UpdateWall/hooks/useUpdateWall.hook', () => ({
  useUpdateWall: () => ({ onUpdate: mockUpdate })
}))

import { UpdateWallScreen } from '@/screens/UpdateWall'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

describe('UpdateWallScreen', () => {
  test('blocks the app with its one update action', () => {
    renderWithIntl({ ui: <UpdateWallScreen /> })

    expect(
      screen.getByRole('heading', { name: 'Update required' })
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Update' }))
    expect(mockUpdate).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
