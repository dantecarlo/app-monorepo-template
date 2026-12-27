import { FONT_FAMILY, FONT_SIZE } from '@app/tokens'
import type { TextStyle } from 'react-native'

import type { TextVariantType } from '@/components/ui/Text/Text.type'
import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

// The typography scale of the mobile app: family, size, line height and
// colour per variant, one sheet per theme so the text follows the active one.
export const textVariantStyles = createThemedStyles({
  build: ({ palette }): Record<TextVariantType, TextStyle> => ({
    amount: {
      color: palette.text.primary,
      fontFamily: `${FONT_FAMILY.display}_700Bold`,
      fontSize: FONT_SIZE.amount.size,
      lineHeight: FONT_SIZE.amount.lineHeight
    },
    amountHero: {
      color: palette.text.primary,
      fontFamily: `${FONT_FAMILY.display}_800ExtraBold`,
      fontSize: FONT_SIZE.amountHero.size,
      lineHeight: FONT_SIZE.amountHero.lineHeight
    },
    body: {
      color: palette.text.primary,
      fontFamily: `${FONT_FAMILY.body}_400Regular`,
      fontSize: FONT_SIZE.body.size,
      lineHeight: FONT_SIZE.body.lineHeight
    },
    caption: {
      color: palette.text.tertiary,
      fontFamily: `${FONT_FAMILY.body}_400Regular`,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight
    },
    heading: {
      color: palette.text.primary,
      fontFamily: `${FONT_FAMILY.display}_700Bold`,
      fontSize: FONT_SIZE.heading.size,
      lineHeight: FONT_SIZE.heading.lineHeight
    },
    label: {
      color: palette.text.secondary,
      fontFamily: `${FONT_FAMILY.body}_500Medium`,
      fontSize: FONT_SIZE.label.size,
      lineHeight: FONT_SIZE.label.lineHeight
    },
    title: {
      color: palette.text.primary,
      fontFamily: `${FONT_FAMILY.display}_600SemiBold`,
      fontSize: FONT_SIZE.title.size,
      lineHeight: FONT_SIZE.title.lineHeight
    }
  })
})
