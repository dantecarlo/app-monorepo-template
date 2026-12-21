import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const navBarStyles = createThemedStyles({
  build: ({ palette }) => ({
    blur: {
      borderRadius: RADIUS.full,
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0
    },
    item: {
      alignItems: 'center',
      gap: SPACING.xs,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm
    },
    label: {
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight
    },
    overlay: {
      backgroundColor: palette.glass.fill,
      borderRadius: RADIUS.full,
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0
    },
    pill: {
      alignItems: 'center',
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.full,
      borderWidth: 1,
      flexDirection: 'row',
      overflow: 'hidden',
      paddingHorizontal: SPACING.sm,
      paddingVertical: SPACING.xs
    }
  })
})
