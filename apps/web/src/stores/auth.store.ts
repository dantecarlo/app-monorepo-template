import type { IAuthSession } from '@app/core'

import type { AuthStatusType, IAuthState } from '@/constants/auth.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

export const selectSession = ({
  state
}: {
  state: IAuthState
}): IAuthSession | null => state.session
export const selectAuthStatus = ({
  state
}: {
  state: IAuthState
}): AuthStatusType => state.status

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

// useShallow keeps the same object while the session and the status are
// unchanged: a selector that builds a new object on every read never settles.
export const useSession = () =>
  useAuthStore.useShallow({
    select: ({ state }) => ({
      session: state.session,
      status: state.status
    })
  })
