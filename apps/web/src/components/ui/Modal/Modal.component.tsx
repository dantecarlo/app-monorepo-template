'use client'

import type { JSX } from 'react'

import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import { MODAL_CLOSE_ICON_SIZE } from '@/components/ui/Modal/Modal.constant'
import {
  MODAL_BODY,
  MODAL_CLOSE_BTN,
  MODAL_TITLE,
  modalPanelVariants,
  modalScrimVariants
} from '@/components/ui/Modal/Modal.style'
import type { IModalProps } from '@/components/ui/Modal/Modal.type'
import { useModalDismiss } from '@/components/ui/Modal/useModalDismiss.hook'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const Modal = ({
  children,
  isOpen,
  onClose,
  size,
  title
}: IModalProps): JSX.Element | null => {
  const { t } = useAppTranslator()

  useModalDismiss({ isOpen, onClose })

  if (!isOpen) {
    return null
  }

  return (
    <div
      aria-modal="true"
      className={modalScrimVariants()}
      onClick={onClose}
      role="dialog"
    >
      <div
        className={modalPanelVariants({ size })}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          aria-label={t({ key: 'components.modal.close' })}
          className={MODAL_CLOSE_BTN}
          onClick={onClose}
          type="button"
        >
          <Icon
            decorative
            name={ICON_NAME.CLOSE}
            size={MODAL_CLOSE_ICON_SIZE}
          />
        </button>

        {title !== undefined && <h2 className={MODAL_TITLE}>{title}</h2>}

        <div className={MODAL_BODY}>{children}</div>
      </div>
    </div>
  )
}
