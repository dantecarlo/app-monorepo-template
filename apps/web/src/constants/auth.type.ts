import type { IAuthSession } from '@app/core'

export type AuthStatusType =
  | 'authenticated'
  | 'loading'
  | 'unauthenticated'

// The state of the auth store.
export interface IAuthState {
  reset: () => void
  session: IAuthSession | null
  setSession: ({ session }: { session: IAuthSession | null }) => void
  setStatus: ({ status }: { status: AuthStatusType }) => void
  status: AuthStatusType
}
