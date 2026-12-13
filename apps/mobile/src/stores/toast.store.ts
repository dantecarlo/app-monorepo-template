// The mobile twin of apps/web/src/stores/toast.store.ts: the same state,
// actions and 4-second dismissal, written more compactly; both apps create
// their stores through their own createAppStore.

import type { IToast } from '@/constants/toast.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

interface IToastState {
  add: (payload: Omit<IToast, 'id'>) => void
  clear: () => void
  remove: (id: string) => void
  toasts: IToast[]
}

export const selectToasts = (s: IToastState): IToast[] => s.toasts
export const selectAddToast = (s: IToastState) => s.add
export const selectRemoveToast = (s: IToastState) => s.remove

const idCounter = { next: 1 }
const AUTO_DISMISS_MS = 4_000

export const useToastStore = createAppStore<IToastState>({
  initializer: ({ set }) => ({
    add(payload) {
      const id = String(idCounter.next++)
      set((s) => ({ toasts: [...s.toasts, { ...payload, id }] }))
      setTimeout(
        () =>
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        AUTO_DISMISS_MS
      )
    },
    clear() {
      set({ toasts: [] })
    },
    remove(id) {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
    },
    toasts: []
  })
})
