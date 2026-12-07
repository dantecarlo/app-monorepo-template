import type { IToast } from '@/constants/toast.type'

export interface IToastDismissParams {
  id: string
}

export interface IToastProps {
  onDismiss: (params: IToastDismissParams) => void
  toasts: IToast[]
}
