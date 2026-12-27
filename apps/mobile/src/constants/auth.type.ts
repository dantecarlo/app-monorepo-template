// The auth state the auth store holds and every session reader selects from,
// so it lives at the global level the store and its readers share.

import type { IAuthSession } from '@app/core'

export type AuthStatusType =
  | 'authenticated'
  | 'loading'
  | 'unauthenticated'

export interface ISetSessionParams {
  session: IAuthSession | null
}

export interface ISetStatusParams {
  status: AuthStatusType
}

export interface IAuthState {
  reset: () => void
  session: IAuthSession | null
  setSession: ({ session }: ISetSessionParams) => void
  setStatus: ({ status }: ISetStatusParams) => void
  status: AuthStatusType
}
