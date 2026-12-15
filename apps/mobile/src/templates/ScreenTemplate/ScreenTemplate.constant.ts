import { SPACING } from '@app/tokens'
import { Platform } from 'react-native'

// The room a floating footer needs under the content: its height and its
// offset, four steps of the largest spacing.
export const SCREEN_TEMPLATE_FLOATING_CLEARANCE = SPACING['3xl'] * 4

// How far a floating footer sits above the bottom edge: lower on Android,
// whose gesture bar takes less room.
export const screenTemplateFloatingOffset = Platform.select({
  android: SPACING.lg,
  default: SPACING['2xl']
})
