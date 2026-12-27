import { AUTO_DISMISS_MS } from '@/constants/toast.constant'
import type { IToast, IToastState } from '@/constants/toast.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

// ---------------------------------------------------------------------------
// Selectors — prefer named selectors over inline arrow functions
// to avoid unnecessary re-renders.
// ---------------------------------------------------------------------------

export const selectToasts = ({
  state
}: {
  state: IToastState
}): IToast[] => state.toasts
export const selectAddToast = ({ state }: { state: IToastState }) =>
  state.add
export const selectRemoveToast = ({ state }: { state: IToastState }) =>
  state.remove

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

const idCounter = { next: 1 }

export const useToastStore = createAppStore<IToastState>({
  initializer: ({ get, set }) => ({
    add({ ...payload }) {
      const id = String(idCounter.next++)
      const toast: IToast = { ...payload, id }
      set({ toasts: [...get().toasts, toast] })

      // Auto-dismiss after 4 seconds
      setTimeout(() => {
        set({ toasts: get().toasts.filter((t) => t.id !== id) })
      }, AUTO_DISMISS_MS)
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
