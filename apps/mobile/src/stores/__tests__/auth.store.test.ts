import type { IAuthSession } from '@app/core'
import { beforeEach, describe, expect, test } from 'vitest'

import {
  selectAuthStatus,
  selectSession,
  useAuthStore
} from '@/stores/auth.store'

const MOCK_SESSION: IAuthSession = {
  accessToken: 'token-abc',
  expiresAt: null,
  userId: 'user-1'
}

beforeEach(() => {
  useAuthStore.setState({ session: null, status: 'loading' })
})

describe('auth.store (mobile)', () => {
  test('starts in loading status with no session', () => {
    const state = useAuthStore.getState()
    expect(state.status).toBe('loading')
    expect(state.session).toBeNull()
  })

  test('setSession updates the session slice', () => {
    useAuthStore.getState().setSession({ session: MOCK_SESSION })
    expect(selectSession({ state: useAuthStore.getState() })).toEqual(
      MOCK_SESSION
    )
  })

  test('setStatus transitions to authenticated', () => {
    useAuthStore.getState().setStatus({ status: 'authenticated' })
    expect(selectAuthStatus({ state: useAuthStore.getState() })).toBe(
      'authenticated'
    )
  })

  test('reset clears session and sets unauthenticated', () => {
    useAuthStore.getState().setSession({ session: MOCK_SESSION })
    useAuthStore.getState().setStatus({ status: 'authenticated' })
    useAuthStore.getState().reset()
    expect(selectSession({ state: useAuthStore.getState() })).toBeNull()
    expect(selectAuthStatus({ state: useAuthStore.getState() })).toBe(
      'unauthenticated'
    )
  })
})
