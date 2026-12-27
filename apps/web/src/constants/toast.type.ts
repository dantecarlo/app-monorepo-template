import type { TOAST_VARIANT } from '@/constants/toast.constant'

// A toast: queued by the toast store, raised by a mutation and drawn by
// ui/Toast, so it lives at the global level every one of them reads.

export type ToastVariantType =
  (typeof TOAST_VARIANT)[keyof typeof TOAST_VARIANT]

export interface IToast {
  id: string
  message: string
  variant: ToastVariantType
}

// The state of the toast store.
export interface IToastState {
  add: (payload: Omit<IToast, 'id'>) => void
  clear: () => void
  remove: ({ id }: { id: string }) => void
  toasts: IToast[]
}
