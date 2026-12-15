// The mobile twin of apps/web/src/stores/toast.store.ts: the same state,
// actions and 4-second dismissal, written more compactly; both apps create
// their stores through their own createAppStore.

import { AUTO_DISMISS_MS } from '@/constants/toast.constant'
import type { IToast, IToastState } from '@/constants/toast.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'
import type { IAppStoreSelectorParams } from '@/lib/store/createAppStore.type'

export const selectToasts = ({
  state
}: IAppStoreSelectorParams<IToastState>): IToast[] => state.toasts
export const selectAddToast = ({
  state
}: IAppStoreSelectorParams<IToastState>) => state.add
export const selectRemoveToast = ({
  state
}: IAppStoreSelectorParams<IToastState>) => state.remove

const idCounter = { next: 1 }

export const useToastStore = createAppStore<IToastState>({
  initializer: ({ get, set }) => ({
    add({ message, variant }) {
      const id = String(idCounter.next++)
      set({ toasts: [...get().toasts, { id, message, variant }] })
      setTimeout(
        () => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
        AUTO_DISMISS_MS
      )
    },
    clear() {
      set({ toasts: [] })
    },
    remove({ id }) {
      set({ toasts: get().toasts.filter((t) => t.id !== id) })
    },
    toasts: []
  })
})
