import { COLORS, RADIUS, RN_SHADOWS } from '@app/tokens'

import {
  KNOB_SIZE,
  TRACK_HEIGHT,
  TRACK_WIDTH
} from '@/components/ui/Toggle/Toggle.constant'
import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const toggleStyles = createThemedStyles({
  build: ({ palette }) => ({
    knob: {
      backgroundColor: palette.knob.off,
      borderRadius: RADIUS.full,
      height: KNOB_SIZE,
      left: 2,
      position: 'absolute',
      top: 2,
      width: KNOB_SIZE,
      ...RN_SHADOWS.card
    },
    knobOn: {
      backgroundColor: palette.knob.on
    },
    track: {
      borderRadius: RADIUS.full,
      height: TRACK_HEIGHT,
      justifyContent: 'center',
      overflow: 'hidden',
      width: TRACK_WIDTH
    },
    trackOff: {
      backgroundColor: palette.neutralTint
    }
  })
})

export const GRADIENT_COLORS: [string, string] = [
  COLORS.accentLight,
  COLORS.accent
]
