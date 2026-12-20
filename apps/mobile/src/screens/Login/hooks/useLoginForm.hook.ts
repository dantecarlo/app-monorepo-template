import { useCallback, useReducer, useState } from 'react'

import {
  EMPTY_VALUES,
  LOGIN_EMAIL_PATTERN,
  LOGIN_ERROR_KEY,
  LOGIN_MIN_PASSWORD_LENGTH
} from '@/screens/Login/Login.constant'
import type {
  ILoginFormErrors,
  ILoginFormValues,
  IUseLoginFormResult
} from '@/screens/Login/models/Login.type'

const validate = ({
  email,
  password
}: ILoginFormValues): ILoginFormErrors => {
  const errors: ILoginFormErrors = {}

  if (!LOGIN_EMAIL_PATTERN.test(email)) {
    errors.email = LOGIN_ERROR_KEY.EMAIL
  }
  if (password.length < LOGIN_MIN_PASSWORD_LENGTH) {
    errors.password = LOGIN_ERROR_KEY.PASSWORD
  }

  return errors
}

/**
 * Owns all LoginScreen form behaviour — field state, validation, and submit
 * handling — so the view stays render-only (code-standards: logic-in-hook).
 * Returns translation KEYS for errors; the view localises them.
 */
export const useLoginForm = (): IUseLoginFormResult => {
  // Each change starts from the latest values, so two in one render both stay.
  const [values, changeValues] = useReducer(
    (prev: ILoginFormValues, change: Partial<ILoginFormValues>) => ({
      ...prev,
      ...change
    }),
    EMPTY_VALUES
  )
  const [errors, setErrors] = useState<ILoginFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const onEmailChange = useCallback((email: string) => {
    changeValues({ email })
  }, [])

  const onPasswordChange = useCallback((password: string) => {
    changeValues({ password })
  }, [])

  const onSubmit = useCallback(() => {
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setIsSubmitting(true)
  }, [values])

  return {
    errors,
    isSubmitting,
    onEmailChange,
    onPasswordChange,
    onSubmit,
    values
  }
}
