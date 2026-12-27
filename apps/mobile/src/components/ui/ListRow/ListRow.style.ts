import { FONT_FAMILY, FONT_SIZE, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const listRowStyles = createThemedStyles({
  build: ({ palette }) => ({
    container: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: SPACING.md,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md
    },
    divider: {
      borderTopColor: palette.divider,
      borderTopWidth: 1
    },
    leading: {
      flexShrink: 0
    },
    subtitle: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight,
      marginTop: 2
    },
    textBlock: {
      flex: 1,
      minWidth: 0
    },
    title: {
      color: palette.text.primary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
    },
    trailing: {
      flexShrink: 0
    }
  })
})
