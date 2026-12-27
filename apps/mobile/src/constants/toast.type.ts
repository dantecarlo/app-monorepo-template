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

export interface IRemoveToastParams {
  id: string
}

export interface IToastState {
  add: ({ message, variant }: Omit<IToast, 'id'>) => void
  clear: () => void
  remove: ({ id }: IRemoveToastParams) => void
  toasts: IToast[]
}
