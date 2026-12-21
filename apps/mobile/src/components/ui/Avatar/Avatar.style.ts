import { RADIUS } from '@app/tokens'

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
