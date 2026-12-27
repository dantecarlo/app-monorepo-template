import type { CONFIRM_DIALOG_TONE } from '@/components/ui/ConfirmDialog/ConfirmDialog.constant'

export type ConfirmDialogToneType =
  (typeof CONFIRM_DIALOG_TONE)[keyof typeof CONFIRM_DIALOG_TONE]

export interface IConfirmDialogProps {
  cancelLabel?: string
  confirmLabel?: string
  isOpen: boolean
  message: string
  onCancel: () => void
  onConfirm: () => void
  title?: string
  tone?: ConfirmDialogToneType
}
