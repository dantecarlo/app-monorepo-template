import type { ViewProps } from 'react-native'

import type { ToastVariantType } from '@/constants/toast.type'
import { createThemedValues } from '@/lib/theme/createThemedStyles.helper'

export const TOAST_BOTTOM_OFFSET = 32
export const TOAST_DOT_SIZE = 8

// The viewport takes no touch itself; its toasts do.
export const TOAST_VIEWPORT_POINTER_EVENTS =
  'box-none' satisfies ViewProps['pointerEvents']

// The glyph of the dismiss button, whose name is its accessibility label.
export const TOAST_DISMISS_GLYPH = '×'

export const toastDotColor = createThemedValues({
  build: ({ palette }): Record<ToastVariantType, string> => ({
    error: palette.danger,
    info: palette.text.secondary,
    success: palette.success,
    warning: palette.warning
  })
})
