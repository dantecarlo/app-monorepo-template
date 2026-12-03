import { spacing } from '@app/tokens'
import { Platform } from 'react-native'

export enum ScreenSectionStatusEnum {
  EMPTY = 'empty',
  ERROR = 'error',
  LOADING = 'loading',
  READY = 'ready'
}

// One scroll event per frame is enough to flip the header's elevation.
export const SCREEN_TEMPLATE_SCROLL_THROTTLE = 16

// The room a docked nav needs under the content: its height and its offset,
// four steps of the largest spacing, the 128 px of the web app's pb-32.
export const SCREEN_TEMPLATE_DOCK_CLEARANCE = spacing['3xl'] * 4

// iOS lifts the footer by padding; Android resizes the window on its own.
export const SCREEN_TEMPLATE_KEYBOARD_BEHAVIOR = Platform.select({
  default: undefined,
  ios: 'padding' as const
})
