import { FONT_FAMILY, FONT_SIZE, SPACING } from '@app/tokens'

import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const OFFLINE_BANNER_ICON_SIZE = 16

export const offlineBannerStyles = createThemedStyles({
  build: ({ palette }) => ({
    container: {
      alignItems: 'center',
      backgroundColor: palette.warningTint,
      borderBottomColor: palette.warningStroke,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: SPACING.sm,
      justifyContent: 'center',
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.sm
    },
    label: {
      color: palette.warning,
      fontFamily: `${FONT_FAMILY.body}_500Medium`,
      fontSize: FONT_SIZE.label.size,
      lineHeight: FONT_SIZE.label.lineHeight
    }
  })
})
