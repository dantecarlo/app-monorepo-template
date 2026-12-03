import { fontFamily, fontSize, radius, spacing } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const STATUS_MESSAGE_ILLUSTRATION_SIZE = 64

const illustration = {
  alignItems: 'center',
  borderRadius: radius.full,
  height: STATUS_MESSAGE_ILLUSTRATION_SIZE,
  justifyContent: 'center',
  width: STATUS_MESSAGE_ILLUSTRATION_SIZE
} as const

export const STATUS_MESSAGE_STYLES = createThemedStyles({
  build: (palette) => ({
    actions: {
      alignItems: 'center',
      gap: spacing.md,
      marginTop: spacing.sm
    },
    container: {
      alignItems: 'center',
      gap: spacing.lg,
      padding: spacing['2xl']
    },
    illustrationEmpty: {
      ...illustration,
      backgroundColor: palette.neutralTint
    },
    illustrationError: {
      ...illustration,
      backgroundColor: palette.dangerTint
    },
    illustrationInfo: {
      ...illustration,
      backgroundColor: palette.accentTint
    },
    illustrationSuccess: {
      ...illustration,
      backgroundColor: palette.successTint
    },
    illustrationWall: {
      ...illustration,
      backgroundColor: palette.warningTint
    },
    message: {
      color: palette.text.secondary,
      fontFamily: fontFamily.body,
      fontSize: fontSize.body.size,
      lineHeight: fontSize.body.lineHeight,
      textAlign: 'center'
    },
    title: {
      color: palette.text.primary,
      fontFamily: fontFamily.display,
      fontSize: fontSize.heading.size,
      lineHeight: fontSize.heading.lineHeight,
      textAlign: 'center'
    }
  })
})
