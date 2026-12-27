import type { ReactNode } from 'react'

import type { MODAL_SIZE } from '@/components/ui/Modal/Modal.constant'

export type ModalSizeType = (typeof MODAL_SIZE)[keyof typeof MODAL_SIZE]

export interface IModalProps {
  children?: ReactNode
  isOpen: boolean
  onClose: () => void
  size?: ModalSizeType
  title?: string
}

export interface IUseModalDismissParams {
  isOpen: boolean
  onClose: () => void
}
