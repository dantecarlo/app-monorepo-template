import { RADIUS, RN_SHADOWS, SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

// Layout only — theme-variant fill/stroke/tint come from useGlassCard so the
// surface flips with the active theme. overlay/root carry no static color.
export const glassCardStyles = StyleSheet.create({
  blur: {
    borderRadius: RADIUS.xl,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0
  },
  content: {
    flex: 1
  },
  overlay: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0
  },
  root: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
    ...RN_SHADOWS.card
  }
})

export const GLASS_CARD_PADDING_VALUE = {
  lg: SPACING.xl,
  md: SPACING.lg,
  none: 0
} as const

export const GLASS_CARD_BORDER_RADIUS = {
  lg: RADIUS.lg,
  xl: RADIUS.xl
} as const
