import { FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import { HEIGHT } from '@/components/ui/SearchBar/SearchBar.constant'
import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const searchBarStyles = createThemedStyles({
  build: ({ palette }) => ({
    container: {
      alignItems: 'center',
      backgroundColor: palette.glass.fill,
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: SPACING.sm,
      height: HEIGHT,
      paddingHorizontal: SPACING.md
    },
    input: {
      color: palette.text.primary,
      flex: 1,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
    }
  })
})
