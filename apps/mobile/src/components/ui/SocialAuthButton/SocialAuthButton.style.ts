import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const SOCIAL_AUTH_GLYPH_SIZE = 18

export const socialAuthStyles = createThemedStyles({
  build: ({ palette }) => ({
    button: {
      alignItems: 'center',
      backgroundColor: palette.glass.fill,
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.full,
      borderWidth: 1,
      flexDirection: 'row',
      gap: SPACING.md,
      justifyContent: 'center',
      paddingHorizontal: SPACING.xl,
      paddingVertical: SPACING.md
    },
    label: {
      color: palette.text.primary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.button.size,
      fontWeight: '500',
      lineHeight: FONT_SIZE.button.lineHeight
    }
  })
})
