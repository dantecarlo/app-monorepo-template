import type { IAuthGateway } from '@app/core'
import { describe, expect, test, vi } from 'vitest'

vi.mock('@/providers/AuthProvider/useAuthBootstrap.hook', () => ({
  useAuthBootstrap: vi.fn()
}))

import { AuthProvider } from '@/providers/AuthProvider/AuthProvider.provider'
import { useAuthBootstrap } from '@/providers/AuthProvider/useAuthBootstrap.hook'

const makeGateway = (): IAuthGateway => ({
  getSession: vi.fn().mockResolvedValue(null),
  onAuthStateChange: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  signIn: vi.fn(),
  signOut: vi.fn()
})

describe('AuthProvider (mobile)', () => {
  test('calls getSession on mount via bootstrap', () => {
    const gateway = makeGateway()
    AuthProvider({ children: null, gateway })
    expect(useAuthBootstrap).toHaveBeenCalledWith({ gateway })
  })
})
