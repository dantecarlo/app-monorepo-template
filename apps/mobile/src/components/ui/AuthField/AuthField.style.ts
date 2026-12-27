import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const authFieldStyles = createThemedStyles({
  build: ({ palette }) => ({
    errorText: {
      color: palette.danger,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight
    },
    helperText: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight
    },
    input: {
      color: palette.text.primary,
      flex: 1,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
    },
    label: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.label.size,
      lineHeight: FONT_SIZE.label.lineHeight
    },
    revealButton: {
      marginLeft: SPACING.sm,
      padding: SPACING.xs
    },
    root: {
      gap: SPACING.xs
    },
    wrapper: {
      alignItems: 'center',
      backgroundColor: palette.glass.fill,
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      flexDirection: 'row',
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm
    },
    wrapperError: {
      borderColor: palette.danger
    },
    wrapperFocused: {
      borderColor: palette.accent
    }
  })
})
