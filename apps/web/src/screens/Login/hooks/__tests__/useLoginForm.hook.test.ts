import { beforeEach, describe, expect, test, vi } from 'vitest'

const { mockSignIn } = vi.hoisted(() => ({ mockSignIn: vi.fn() }))

vi.mock('@/lib/routing', async () =>
  (await import('@/test/routing.helper')).createRoutingDouble()
)

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: ({ key }: { key: string }) => key
  })
}))

vi.mock('@/lib/auth/authGateway.adapter', () => ({
  getAuthGateway: () => ({ signIn: mockSignIn })
}))

import { useLoginForm } from '@/screens/Login/hooks/useLoginForm.hook'
import {
  LOGIN_ERROR_KEY,
  LOGIN_MIN_PASSWORD_LENGTH
} from '@/screens/Login/Login.constant'
import { createQueryWrapper } from '@/test/query.helper'
import { act, renderHook, waitFor } from '@/test/test.helper'

const VALID_EMAIL = 'user@example.com'
const validPassword = 'a'.repeat(LOGIN_MIN_PASSWORD_LENGTH)

const renderForm = () =>
  renderHook(() => useLoginForm(), { wrapper: createQueryWrapper() })

const fillValid = ({
  result
}: {
  result: { current: ReturnType<typeof useLoginForm> }
}) => {
  act(() => {
    result.current.onEmailChange(VALID_EMAIL)
  })
  act(() => {
    result.current.onPasswordChange(validPassword)
  })
}

describe('useLoginForm', () => {
  beforeEach(() => {
    mockSignIn.mockReset()
    mockSignIn.mockReturnValue(new Promise(() => {}))
  })

  test('starts empty with no errors and not submitting', () => {
    const { result } = renderForm()

    expect(result.current.values).toEqual({ email: '', password: '' })
    expect(result.current.errors).toEqual({})
    expect(result.current.isSubmitting).toBe(false)
  })

  test('tracks email and password input', () => {
    const { result } = renderForm()

    act(() => {
      result.current.onEmailChange('user@example.com')
    })
    act(() => {
      result.current.onPasswordChange('secret-pass')
    })

    expect(result.current.values.email).toBe('user@example.com')
    expect(result.current.values.password).toBe('secret-pass')
  })

  // A password manager fills both fields before the form renders again.
  test('keeps both fields when both change before a render', () => {
    const { result } = renderForm()
    const { onEmailChange, onPasswordChange } = result.current

    act(() => {
      onEmailChange(VALID_EMAIL)
      onPasswordChange(validPassword)
    })

    expect(result.current.values).toEqual({
      email: VALID_EMAIL,
      password: validPassword
    })
  })

  test('reports field error keys for an invalid submit', () => {
    const { result } = renderForm()

    act(() => {
      result.current.onSubmit()
    })

    expect(result.current.errors.email).toBe(LOGIN_ERROR_KEY.EMAIL)
    expect(result.current.errors.password).toBe(LOGIN_ERROR_KEY.PASSWORD)
    expect(result.current.isSubmitting).toBe(false)
  })

  test('sends the values to the sign-in on a valid submit and clears errors', async () => {
    const { result } = renderForm()
    fillValid({ result })

    act(() => {
      result.current.onSubmit()
    })

    expect(result.current.errors).toEqual({})
    await waitFor(() => expect(result.current.isSubmitting).toBe(true))
    expect(mockSignIn).toHaveBeenCalledOnce()
    expect(mockSignIn).toHaveBeenCalledWith({
      email: VALID_EMAIL,
      password: validPassword
    })
  })

  test('does not sign in on an invalid submit', () => {
    const { result } = renderForm()

    act(() => {
      result.current.onSubmit()
    })

    expect(mockSignIn).not.toHaveBeenCalled()
  })
})
