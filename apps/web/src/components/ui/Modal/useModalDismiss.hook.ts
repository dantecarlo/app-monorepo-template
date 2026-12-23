'use client'

import { useEffect } from 'react'

import {
  ESCAPE_KEY,
  KEYDOWN_EVENT,
  SCROLL_LOCKED_OVERFLOW
} from '@/components/ui/Modal/Modal.constant'
import type { IUseModalDismissParams } from '@/components/ui/Modal/Modal.type'

export const useModalDismiss = ({
  isOpen,
  onClose
}: IUseModalDismissParams): void => {
  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === ESCAPE_KEY) {
        onClose()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = SCROLL_LOCKED_OVERFLOW
    document.addEventListener(KEYDOWN_EVENT, handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener(KEYDOWN_EVENT, handleKeyDown)
    }
  }, [isOpen, onClose])
}
