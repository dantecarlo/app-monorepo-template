import type { CONFIRM_DIALOG_TONE_VARIANTS } from '@/components/ui/ConfirmDialog/ConfirmDialog.constant'

export type ConfirmDialogToneType =
  (typeof CONFIRM_DIALOG_TONE_VARIANTS)[number]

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
