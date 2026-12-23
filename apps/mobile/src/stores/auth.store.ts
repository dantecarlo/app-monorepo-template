import type { IAuthSession } from '@app/core'

import { AUTH_STATUS } from '@/constants/auth.constant'
import type { AuthStatusType, IAuthState } from '@/constants/auth.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'
import type { IAppStoreSelectorParams } from '@/lib/store/createAppStore.type'

export const selectSession = ({
  state
}: IAppStoreSelectorParams<IAuthState>): IAuthSession | null =>
  state.session
export const selectAuthStatus = ({
  state
}: IAppStoreSelectorParams<IAuthState>): AuthStatusType => state.status

export const useAuthStore = createAppStore<IAuthState>({
  initializer: ({ set }) => ({
    reset() {
      set({ session: null, status: AUTH_STATUS.UNAUTHENTICATED })
    },
    session: null,
    setSession({ session }) {
      set({ session })
    },
    setStatus({ status }) {
      set({ status })
    },
    status: AUTH_STATUS.LOADING
  })
})
