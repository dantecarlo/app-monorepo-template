import type { IAuthSession } from '@app/core'

import type { AuthStatusType, IAuthState } from '@/constants/auth.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'
import type { IAppStoreStateParams } from '@/lib/store/createAppStore.type'

export const selectSession = ({
  state
}: IAppStoreStateParams<IAuthState>): IAuthSession | null => state.session
export const selectAuthStatus = ({
  state
}: IAppStoreStateParams<IAuthState>): AuthStatusType => state.status

export const useAuthStore = createAppStore<IAuthState>({
  initializer: ({ set }) => ({
    reset() {
      set({ session: null, status: 'unauthenticated' })
    },
    session: null,
    setSession({ session }) {
      set({ session })
    },
    setStatus({ status }) {
      set({ status })
    },
    status: 'loading'
  })
})
