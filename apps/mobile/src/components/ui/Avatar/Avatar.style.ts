import { FONT_FAMILY, RADIUS } from '@app/tokens'
import { StyleSheet } from 'react-native'

import { createThemedValues } from '@/lib/theme/createThemedStyles.helper'

export const avatarVariantColors = createThemedValues({
  build: ({ palette }) =>
    ({
      accent: {
        backgroundColor: palette.accentTint,
        textColor: palette.accent
      },
      glass: {
        backgroundColor: palette.glass.fill,
        textColor: palette.text.secondary
      },
      neutral: {
        backgroundColor: palette.neutralTint,
        textColor: palette.text.secondary
      }
    }) as const
})

export const AVATAR_BORDER_RADIUS: Record<28 | 36 | 44, number> = {
  28: RADIUS.full,
  36: RADIUS.full,
  44: RADIUS.full
}

// The circle centres its initials, set in the body face at semibold.
export const avatarStyles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: FONT_FAMILY.body, fontWeight: '600' }
})
