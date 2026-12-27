import { beforeEach, describe, expect, test } from 'vitest'

import {
  selectAuthStatus,
  selectSession,
  useAuthStore,
  useSession
} from '@/stores/auth.store'
import { act, renderHook } from '@/test/test.helper'

const MOCK_SESSION = {
  accessToken: 'token-abc',
  expiresAt: null,
  userId: 'user-1'
}

beforeEach(() => {
  useAuthStore.setState({
    session: null,
    status: 'loading'
  })
})

describe('auth.store', () => {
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

  test('useSession selector returns session and status together', () => {
    useAuthStore.getState().setSession({ session: MOCK_SESSION })
    useAuthStore.getState().setStatus({ status: 'authenticated' })
    const state = useAuthStore.getState()
    const result = {
      session: selectSession({ state }),
      status: selectAuthStatus({ state })
    }
    expect(result.session).toEqual(MOCK_SESSION)
    expect(result.status).toBe('authenticated')
  })

  test('useSession returns the same object until the session changes', () => {
    const { rerender, result } = renderHook(() => useSession())
    const first = result.current

    rerender()
    expect(result.current).toBe(first)

    act(() => {
      useAuthStore.getState().setSession({ session: MOCK_SESSION })
    })
    expect(result.current).not.toBe(first)
    expect(result.current).toEqual({
      session: MOCK_SESSION,
      status: 'loading'
    })
  })
})
