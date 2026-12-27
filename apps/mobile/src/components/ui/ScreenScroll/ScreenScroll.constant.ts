import type { ScrollViewProps } from 'react-native'

// One scroll event per frame is enough to tell whether the content scrolled.
export const SCREEN_SCROLL_THROTTLE = 16

// A tap on a child still lands while the keyboard is open.
export const SCREEN_SCROLL_KEYBOARD_TAPS =
  'handled' satisfies ScrollViewProps['keyboardShouldPersistTaps']
