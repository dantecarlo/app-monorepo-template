import { describe, expect, test } from 'vitest'

import { useLoginForm } from '@/screens/Login/hooks/useLoginForm.hook'
import { LOGIN_MIN_PASSWORD_LENGTH } from '@/screens/Login/Login.constant'
import { act, renderHook } from '@/test/test.helper'

const VALID_EMAIL = 'user@example.com'
const validPassword = 'a'.repeat(LOGIN_MIN_PASSWORD_LENGTH)

describe('useLoginForm (mobile)', () => {
  // A password manager fills both fields before the form renders again.
  test('keeps both fields when both change before a render', () => {
    const { result } = renderHook(() => useLoginForm())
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
})
