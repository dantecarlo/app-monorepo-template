import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

import { LANGUAGE_SWITCHER_MIN_WIDTH } from '@/components/ui/LanguageSwitcher/LanguageSwitcher.constant'

export const languageSwitcherStyles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    minWidth: LANGUAGE_SWITCHER_MIN_WIDTH,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs
  },
  label: {
    fontFamily: FONT_FAMILY.body,
    fontSize: FONT_SIZE.caption.size,
    fontWeight: '600',
    lineHeight: FONT_SIZE.caption.lineHeight,
    textTransform: 'uppercase'
  }
})
