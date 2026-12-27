import type { FlatListProps } from 'react-native'

// One scroll event per frame is enough to flip a header's elevation.
export const SCREEN_LIST_SCROLL_THROTTLE = 16

// A tap on a child still lands while the keyboard is open.
export const SCREEN_LIST_KEYBOARD_TAPS =
  'handled' satisfies FlatListProps<unknown>['keyboardShouldPersistTaps']
