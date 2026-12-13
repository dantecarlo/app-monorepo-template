import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

import {
  TOAST_BOTTOM_OFFSET,
  TOAST_DOT_SIZE
} from '@/components/ui/Toast/Toast.constant'
import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const toastStyles = createThemedStyles({
  build: ({ palette }) => ({
    dismissGlyph: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
    },
    dot: {
      borderRadius: RADIUS.full,
      height: TOAST_DOT_SIZE,
      width: TOAST_DOT_SIZE
    },
    message: {
      color: palette.text.primary,
      flex: 1,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
    },
    pill: {
      alignItems: 'center',
      backgroundColor: palette.bg.raised,
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.full,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: SPACING.md,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md
    },
    viewport: {
      alignItems: 'center',
      bottom: TOAST_BOTTOM_OFFSET,
      gap: SPACING.sm,
      left: SPACING.lg,
      position: 'absolute',
      right: SPACING.lg
    }
  })
})
