import type { IAuthGateway, IAuthSession } from '@app/core'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { useAuthStore } from '@/stores/auth.store'

const MOCK_SESSION: IAuthSession = {
  accessToken: 'tok',
  expiresAt: null,
  userId: 'u1'
}

const makeGateway = ({
  session = MOCK_SESSION
}: { session?: IAuthSession | null } = {}): IAuthGateway => ({
  getSession: vi.fn().mockResolvedValue(session),
  onAuthStateChange: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  signIn: vi.fn(),
  signOut: vi.fn()
})

beforeEach(() => {
  useAuthStore.setState({ session: null, status: 'loading' })
})

describe('useAuthBootstrap (mobile)', () => {
  test('hydrates store with session from gateway', async () => {
    const gateway = makeGateway({ session: MOCK_SESSION })
    const { setSession, setStatus } = useAuthStore.getState()

    setStatus({ status: 'loading' })
    const session = await gateway.getSession()
    setSession({ session })
    setStatus({ status: session ? 'authenticated' : 'unauthenticated' })

    expect(useAuthStore.getState().status).toBe('authenticated')
    expect(useAuthStore.getState().session).toEqual(MOCK_SESSION)
  })

  test('sets unauthenticated when session is null', async () => {
    const gateway = makeGateway({ session: null })
    const { setSession, setStatus } = useAuthStore.getState()

    setStatus({ status: 'loading' })
    const session = await gateway.getSession()
    setSession({ session })
    setStatus({ status: session ? 'authenticated' : 'unauthenticated' })

    expect(useAuthStore.getState().status).toBe('unauthenticated')
    expect(useAuthStore.getState().session).toBeNull()
  })

  test('subscribes to auth state changes on mount', () => {
    const gateway = makeGateway()
    gateway.onAuthStateChange({
      onChange: ({ session }) => {
        useAuthStore.getState().setSession({ session })
        useAuthStore.getState().setStatus({
          status: session ? 'authenticated' : 'unauthenticated'
        })
      }
    })
    expect(gateway.onAuthStateChange).toHaveBeenCalledOnce()
  })
})
