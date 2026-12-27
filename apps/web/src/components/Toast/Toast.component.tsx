'use client'

import type { JSX } from 'react'

import { Toast as ToastViewport } from '@/components/ui/Toast'
import {
  selectRemoveToast,
  selectToasts,
  useToastStore
} from '@/stores/toast.store'

// The root's toast viewport: ui/Toast drawing the toasts of the toast store,
// each dismissed back into it.
export const Toast = (): JSX.Element => {
  const toasts = useToastStore({ select: selectToasts })
  const remove = useToastStore({ select: selectRemoveToast })

  return (
    <ToastViewport
      onDismiss={({ id }) => remove({ id })}
      toasts={toasts}
    />
  )
}
