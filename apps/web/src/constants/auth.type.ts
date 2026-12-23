import type { IAuthSession } from '@app/core'

import type { AUTH_STATUS } from '@/constants/auth.constant'

export type AuthStatusType = (typeof AUTH_STATUS)[keyof typeof AUTH_STATUS]

// The state of the auth store.
export interface IAuthState {
  reset: () => void
  session: IAuthSession | null
  setSession: ({ session }: { session: IAuthSession | null }) => void
  setStatus: ({ status }: { status: AuthStatusType }) => void
  status: AuthStatusType
}
