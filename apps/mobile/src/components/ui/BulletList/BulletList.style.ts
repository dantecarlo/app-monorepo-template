import { fontSize, radius, spacing } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

// Short statements in one list, each behind an accent dot centred on the
// first line of its text.
export const bulletListStyles = createThemedStyles({
  build: ({ palette }) => ({
    dot: {
      backgroundColor: palette.accent,
      borderRadius: radius.full,
      height: spacing.sm,
      width: spacing.sm
    },
    item: {
      flexDirection: 'row',
      gap: spacing.md
    },
    marker: {
      height: fontSize.body.lineHeight,
      justifyContent: 'center'
    },
    root: {
      gap: spacing.sm
    },
    text: {
      flex: 1
    }
  })
})
