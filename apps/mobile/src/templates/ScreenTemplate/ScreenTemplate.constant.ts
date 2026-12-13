import { spacing } from '@app/tokens'
import { Platform } from 'react-native'

// The room a floating footer needs under the content: its height and its
// offset, four steps of the largest spacing.
export const screenTemplateFloatingClearance = spacing['3xl'] * 4

// How far a floating footer sits above the bottom edge: lower on Android,
// whose gesture bar takes less room.
export const screenTemplateFloatingOffset = Platform.select({
  android: spacing.lg,
  default: spacing['2xl']
})
