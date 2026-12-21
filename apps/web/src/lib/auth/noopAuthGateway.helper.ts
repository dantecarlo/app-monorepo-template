import { AppError, type IAuthGateway } from '@app/core'

import {
  AUTH_NOT_CONFIGURED_MESSAGE,
  SIGN_IN_FAILURE_MESSAGE_KEY
} from '@/lib/auth/authGateway.constant'
import { SignInFailureEnum } from '@/lib/auth/authGateway.type'

/** A sign-in failure the app names, as an AppError with its message key. */
export const toSignInFailure = ({
  cause,
  failure
}: {
  cause: unknown
  failure: SignInFailureEnum
}): AppError =>
  new AppError({
    cause,
    code: failure,
    messageKey: SIGN_IN_FAILURE_MESSAGE_KEY[failure]
  })

/**
 * The gateway of a project that keeps no backend, or whose backend has no
 * settings: no session, no listener, and a sign-in that rejects with the
 * not-configured failure, whose cause carries `message`: a backend names
 * the settings it lacks.
 */
export const createNoopAuthGateway = ({
  message = AUTH_NOT_CONFIGURED_MESSAGE
}: {
  message?: string
} = {}): IAuthGateway => ({
  getSession: () => Promise.resolve(null),
  onAuthStateChange: () => ({ unsubscribe: () => undefined }),
  signIn: () =>
    Promise.reject(
      toSignInFailure({
        cause: new Error(message),
        failure: SignInFailureEnum.NOT_CONFIGURED
      })
    ),
  signOut: () => Promise.resolve()
})
