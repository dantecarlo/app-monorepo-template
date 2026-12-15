import { FONT_FAMILY, FONT_SIZE, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const SCREEN_HEADER_SLOT_SIZE = 40

export const screenHeaderStyles = createThemedStyles({
  build: ({ palette }) => ({
    elevated: {
      backgroundColor: palette.bg.raised,
      borderBottomColor: palette.divider,
      borderBottomWidth: 1
    },
    root: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md
    },
    slot: {
      alignItems: 'center',
      height: SCREEN_HEADER_SLOT_SIZE,
      justifyContent: 'center',
      width: SCREEN_HEADER_SLOT_SIZE
    },
    title: {
      color: palette.text.primary,
      flex: 1,
      fontFamily: FONT_FAMILY.display,
      fontSize: FONT_SIZE.heading.size,
      fontWeight: '600',
      lineHeight: FONT_SIZE.heading.lineHeight,
      textAlign: 'center'
    }
  })
})
