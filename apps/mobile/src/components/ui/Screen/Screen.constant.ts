import { Platform } from 'react-native'

// iOS lifts the content by padding; Android resizes the window on its own.
export const SCREEN_KEYBOARD_BEHAVIOR = Platform.select({
  default: undefined,
  ios: 'padding' as const
})
