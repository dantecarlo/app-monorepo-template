// A toast: queued by the toast store, raised by a mutation and drawn by
// ui/Toast, so it lives at the global level every one of them reads.

export type ToastVariantType = 'success' | 'error' | 'info' | 'warning'

export interface IToast {
  id: string
  message: string
  variant: ToastVariantType
}
