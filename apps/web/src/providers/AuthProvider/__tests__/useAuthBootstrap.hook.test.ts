import type { IAuthGateway, IAuthSession } from '@app/core'
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { useAuthBootstrap } from '@/providers/AuthProvider/useAuthBootstrap.hook'
import { useAuthStore } from '@/stores/auth.store'

const MOCK_SESSION = {
  accessToken: 'tok',
  expiresAt: null,
  userId: 'u1'
}

const makeGateway = ({
  sessionOverride = MOCK_SESSION
}: { sessionOverride?: IAuthSession | null } = {}): IAuthGateway => ({
  getSession: vi.fn().mockResolvedValue(sessionOverride),
  onAuthStateChange: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  signIn: vi.fn(),
  signOut: vi.fn()
})

beforeEach(() => {
  useAuthStore.setState({ session: null, status: 'loading' })
})

describe('useAuthBootstrap', () => {
  test('sets status to authenticated after getSession resolves with a session', async () => {
    const gateway = makeGateway({ sessionOverride: MOCK_SESSION })
    const { unmount } = renderHook(() => useAuthBootstrap({ gateway }))

    await vi.waitFor(() =>
      expect(useAuthStore.getState().status).toBe('authenticated')
    )
    expect(useAuthStore.getState().session).toEqual(MOCK_SESSION)
    unmount()
  })

  test('sets status to unauthenticated when getSession resolves with null', async () => {
    const gateway = makeGateway({ sessionOverride: null })
    const { unmount } = renderHook(() => useAuthBootstrap({ gateway }))

    await vi.waitFor(() =>
      expect(useAuthStore.getState().status).toBe('unauthenticated')
    )
    unmount()
  })

  test('calls unsubscribe on unmount', () => {
    const unsubscribe = vi.fn()
    const gateway = makeGateway()
    ;(
      gateway.onAuthStateChange as ReturnType<typeof vi.fn>
    ).mockReturnValue({
      unsubscribe
    })
    const { unmount } = renderHook(() => useAuthBootstrap({ gateway }))
    unmount()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })

  test('subscribes to auth state changes', () => {
    const gateway = makeGateway()
    const { unmount } = renderHook(() => useAuthBootstrap({ gateway }))
    expect(gateway.onAuthStateChange).toHaveBeenCalledOnce()
    unmount()
  })
})
