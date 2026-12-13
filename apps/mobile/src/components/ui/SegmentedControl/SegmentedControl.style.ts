import { FONT_SIZE, RADIUS, SPACING } from '@app/tokens'

import {
  createThemedStyles,
  createThemedValues
} from '@/lib/theme/createThemedStyles.helper'

export const themedSegmentColors = createThemedValues({
  build: ({ palette }) =>
    ({
      active: {
        backgroundColor: palette.accentTint,
        textColor: palette.accent
      },
      inactive: {
        backgroundColor: 'transparent',
        textColor: palette.text.secondary
      }
    }) as const
})

export const segmentedControlStyles = createThemedStyles({
  build: ({ palette }) => ({
    segment: {
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.xs
    },
    segmentLabel: {
      fontSize: FONT_SIZE.label.size,
      lineHeight: FONT_SIZE.label.lineHeight
    },
    track: {
      backgroundColor: palette.glass.fill,
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.full,
      borderWidth: 1,
      flexDirection: 'row',
      gap: SPACING.xs,
      padding: SPACING.xs
    }
  })
})
