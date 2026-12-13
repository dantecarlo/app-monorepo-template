import { FONT_FAMILY, FONT_SIZE, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const authCardStyles = createThemedStyles({
  build: ({ palette }) => ({
    brandLabel: {
      color: palette.text.primary,
      fontFamily: FONT_FAMILY.display,
      fontSize: FONT_SIZE.display.size,
      fontWeight: '700',
      lineHeight: FONT_SIZE.display.lineHeight,
      marginTop: SPACING.md,
      textAlign: 'center'
    },
    form: {
      alignSelf: 'stretch'
    },
    header: {
      alignItems: 'center'
    },
    root: {
      alignItems: 'center',
      alignSelf: 'stretch',
      gap: SPACING['3xl']
    },
    subtitle: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight,
      marginTop: SPACING.xs,
      textAlign: 'center'
    },
    title: {
      color: palette.text.primary,
      fontFamily: FONT_FAMILY.display,
      fontSize: FONT_SIZE.heading.size,
      fontWeight: '600',
      lineHeight: FONT_SIZE.heading.lineHeight,
      marginTop: SPACING.xl,
      textAlign: 'center'
    }
  })
})
