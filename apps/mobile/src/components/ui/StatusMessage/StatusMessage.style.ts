import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const STATUS_MESSAGE_ILLUSTRATION_SIZE = 64

const ILLUSTRATION = {
  alignItems: 'center',
  borderRadius: RADIUS.full,
  height: STATUS_MESSAGE_ILLUSTRATION_SIZE,
  justifyContent: 'center',
  width: STATUS_MESSAGE_ILLUSTRATION_SIZE
} as const

export const statusMessageStyles = createThemedStyles({
  build: ({ palette }) => ({
    actions: {
      alignItems: 'center',
      gap: SPACING.md,
      marginTop: SPACING.sm
    },
    container: {
      alignItems: 'center',
      gap: SPACING.lg,
      padding: SPACING['2xl']
    },
    illustrationEmpty: {
      ...ILLUSTRATION,
      backgroundColor: palette.neutralTint
    },
    illustrationError: {
      ...ILLUSTRATION,
      backgroundColor: palette.dangerTint
    },
    illustrationInfo: {
      ...ILLUSTRATION,
      backgroundColor: palette.accentTint
    },
    illustrationSuccess: {
      ...ILLUSTRATION,
      backgroundColor: palette.successTint
    },
    illustrationWall: {
      ...ILLUSTRATION,
      backgroundColor: palette.warningTint
    },
    message: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight,
      textAlign: 'center'
    },
    title: {
      color: palette.text.primary,
      fontFamily: FONT_FAMILY.display,
      fontSize: FONT_SIZE.heading.size,
      lineHeight: FONT_SIZE.heading.lineHeight,
      textAlign: 'center'
    }
  })
})
