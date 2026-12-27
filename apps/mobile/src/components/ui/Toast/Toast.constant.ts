import type { ToastVariantType } from '@/constants/toast.type'
import { createThemedValues } from '@/lib/theme/createThemedStyles.helper'

export const TOAST_BOTTOM_OFFSET = 32
export const TOAST_DOT_SIZE = 8

export const toastDotColor = createThemedValues({
  build: ({ palette }): Record<ToastVariantType, string> => ({
    error: palette.danger,
    info: palette.text.secondary,
    success: palette.success,
    warning: palette.warning
  })
})
