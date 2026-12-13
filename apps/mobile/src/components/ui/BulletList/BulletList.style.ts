import { FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

// Short statements in one list, each behind an accent dot centred on the
// first line of its text.
export const bulletListStyles = createThemedStyles({
  build: ({ palette }) => ({
    dot: {
      backgroundColor: palette.accent,
      borderRadius: RADIUS.full,
      height: SPACING.sm,
      width: SPACING.sm
    },
    item: {
      flexDirection: 'row',
      gap: SPACING.md
    },
    marker: {
      height: FONT_SIZE.body.lineHeight,
      justifyContent: 'center'
    },
    root: {
      gap: SPACING.sm
    },
    text: {
      flex: 1
    }
  })
})
