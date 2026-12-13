import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const logoStyles = StyleSheet.create({
  wordmark: {
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg
  },
  wordmarkText: {
    fontFamily: FONT_FAMILY.display,
    fontSize: FONT_SIZE.display.size,
    fontWeight: '700',
    lineHeight: FONT_SIZE.display.lineHeight
  }
})
