import { SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const screenFooterStyles = createThemedStyles({
  build: ({ palette }) => ({
    root: {
      backgroundColor: palette.bg.raised,
      borderTopColor: palette.divider,
      borderTopWidth: 1,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md
    }
  })
})
