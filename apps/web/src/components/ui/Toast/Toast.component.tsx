'use client'

import type { JSX } from 'react'

import { TOAST_DISMISS_GLYPH } from '@/components/ui/Toast/Toast.constant'
import {
  TOAST_DISMISS_BTN,
  TOAST_MESSAGE,
  TOAST_VIEWPORT,
  toastDotVariants,
  toastPillVariants
} from '@/components/ui/Toast/Toast.style'
import type { IToastProps } from '@/components/ui/Toast/Toast.type'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

// The toast viewport: the toasts it is given, each with a dismiss button
// that hands the toast back to `onDismiss`.
export const Toast = ({ onDismiss, toasts }: IToastProps): JSX.Element => {
  const { t } = useAppTranslator()

  return (
    <div aria-live="polite" className={TOAST_VIEWPORT} role="status">
      {toasts.map((toast) => (
        <div className={toastPillVariants()} key={toast.id}>
          <span
            aria-hidden="true"
            className={toastDotVariants({ variant: toast.variant })}
          />
          <p className={TOAST_MESSAGE}>{toast.message}</p>
          <button
            aria-label={t({ key: 'common.dismiss' })}
            className={TOAST_DISMISS_BTN}
            onClick={() => onDismiss({ id: toast.id })}
            type="button"
          >
            {TOAST_DISMISS_GLYPH}
          </button>
        </div>
      ))}
    </div>
  )
}
