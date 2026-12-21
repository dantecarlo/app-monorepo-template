import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const CONFIRM_PRESSED_OPACITY = 0.85

export const confirmDialogStyles = createThemedStyles({
  build: ({ palette }) => ({
    actions: {
      flexDirection: 'row',
      gap: SPACING.md,
      justifyContent: 'flex-end',
      marginTop: SPACING.lg
    },
    cancelButton: {
      backgroundColor: palette.glass.fill,
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.full,
      borderWidth: 1,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md
    },
    cancelLabel: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.display,
      fontSize: FONT_SIZE.button.size,
      lineHeight: FONT_SIZE.button.lineHeight
    },
    confirmButton: {
      backgroundColor: palette.danger,
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md
    },
    confirmLabel: {
      color: palette.text.primary,
      fontFamily: FONT_FAMILY.display,
      fontSize: FONT_SIZE.button.size,
      lineHeight: FONT_SIZE.button.lineHeight
    },
    message: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight,
      marginBottom: SPACING.md
    }
  })
})
