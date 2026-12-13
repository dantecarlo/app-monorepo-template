import {
  type IAuthSession,
  type ISignInWithPasswordParams,
  runCall
} from '@app/core'

import { getAuthGateway } from '@/lib/auth/authGateway.adapter'

/**
 * Signs in with an email and a password through the auth gateway port.
 * Resolves to the gateway's session; a rejection becomes the AppError
 * buildServiceError makes of it, whose messageKey the mutation toast
 * resolves, never a field error.
 */
export const signInWithPassword = ({
  ...credentials
}: ISignInWithPasswordParams): Promise<IAuthSession> =>
  runCall({ call: () => getAuthGateway().signIn(credentials) })
