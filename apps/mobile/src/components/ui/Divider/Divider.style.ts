import { FONT_FAMILY, FONT_SIZE, SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const dividerStyles = createThemedStyles({
  build: ({ palette }) => ({
    label: {
      color: palette.text.tertiary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight
    },
    root: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: SPACING.md
    },
    rule: {
      backgroundColor: palette.divider,
      flex: 1,
      height: StyleSheet.hairlineWidth
    }
  })
})
