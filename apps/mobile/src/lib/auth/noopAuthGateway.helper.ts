import type { IAuthGateway } from '@app/core'

import { AUTH_NOT_CONFIGURED_MESSAGE } from '@/lib/auth/noopAuthGateway.constant'

/**
 * The gateway of a project that keeps no backend, or whose backend has no
 * settings: no session, no listener, and a sign-in that rejects with
 * `message`, in which a backend names the settings it lacks.
 */
export const createNoopAuthGateway = ({
  message = AUTH_NOT_CONFIGURED_MESSAGE
}: {
  message?: string
} = {}): IAuthGateway => ({
  getSession: () => Promise.resolve(null),
  onAuthStateChange: () => ({ unsubscribe: () => undefined }),
  signIn: () => Promise.reject(new Error(message)),
  signOut: () => Promise.resolve()
})
