import { FONT_FAMILY, FONT_SIZE, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const SETTING_ROW_CHEVRON_SIZE = 16

export const settingRowStyles = createThemedStyles({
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
    label: {
      color: palette.text.primary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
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
    trailing: {
      alignItems: 'center',
      flexDirection: 'row',
      flexShrink: 0
    },
    value: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
    }
  })
})
