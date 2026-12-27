import type { PlatformOSType } from 'react-native'

import type { IconNameType } from '@/components/ui/Icon/Icon.type'

// The name of every glyph the block draws; the type file derives the name
// union from it, and a caller passes a member.
export const ICON_NAME = {
  ALERT_CIRCLE: 'alert-circle',
  ARROW_LEFT: 'arrow-left',
  ARROW_RIGHT: 'arrow-right',
  BELL: 'bell',
  CHECK: 'check',
  CHEVRON_DOWN: 'chevron-down',
  CHEVRON_LEFT: 'chevron-left',
  CHEVRON_RIGHT: 'chevron-right',
  CLOCK: 'clock',
  CLOSE: 'close',
  EDIT: 'edit',
  EYE: 'eye',
  EYE_OFF: 'eye-off',
  FILTER: 'filter',
  HOME: 'home',
  INFO: 'info',
  LOGOUT: 'logout',
  SEARCH: 'search',
  SETTINGS: 'settings',
  USER: 'user'
} as const

// The frame every stroked glyph is drawn in: no fill and a round stroke, on a
// 24-unit square.
export const ICON_FRAME = {
  FILL: 'none',
  LINE_CAP: 'round',
  LINE_JOIN: 'round',
  VIEW_BOX: '0 0 24 24'
} as const

// The platforms whose screen readers read an icon's label.
export const NATIVE_PLATFORMS: readonly PlatformOSType[] = [
  'android',
  'ios'
]

export const DEFAULT_ICON_SIZE = 24
export const STROKE_WIDTH = 2

export const ICON_PATHS: Record<IconNameType, string> = {
  'alert-circle':
    'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM12 8v4m0 4h.01',
  'arrow-left': 'M19 12H5m0 0l7 7m-7-7l7-7',
  'arrow-right': 'M5 12h14m0 0l-7-7m7 7l-7 7',
  bell: 'M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9m-4.27 13a2 2 0 01-3.46 0',
  check: 'M5 13l4 4L19 7',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-left': 'M15 18l-6-6 6-6',
  'chevron-right': 'M9 18l6-6-6-6',
  clock:
    'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm0-14v4l2.5 2.5',
  close: 'M18 6L6 18M6 6l12 12',
  edit: 'M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  eye: 'M1 12S5 5 12 5s11 7 11 7-4 7-11 7S1 12 1 12zm11 3a3 3 0 100-6 3 3 0 000 6z',
  'eye-off':
    'M9.9 4.24A9.12 9.12 0 0112 4c7 0 10 8 10 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22M6.61 6.61A18.5 18.5 0 002 12s3 8 10 8a9.12 9.12 0 005.39-1.61',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
  home: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9zm6 11V12h6v8',
  info: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm0-10v4m0-8h.01',
  logout: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4m7 14l5-5-5-5m5 5H9',
  search: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  settings:
    'M12 15a3 3 0 100-6 3 3 0 000 6zm7.071-3a7.071 7.071 0 00-.116-1.272l1.553-1.21a.75.75 0 00.18-.96l-1.5-2.598a.75.75 0 00-.913-.328l-1.829.737A6.97 6.97 0 0015 5.967V4a.75.75 0 00-.75-.75h-3A.75.75 0 0010.5 4v1.967a6.97 6.97 0 00-1.446.8l-1.829-.737a.75.75 0 00-.913.328l-1.5 2.598a.75.75 0 00.18.96l1.553 1.21A7.17 7.17 0 004.93 12c0 .44.042.87.116 1.272l-1.553 1.21a.75.75 0 00-.18.96l1.5 2.598a.75.75 0 00.913.328l1.829-.737c.449.305.926.556 1.446.8V20a.75.75 0 00.75.75h3A.75.75 0 0013.5 20v-1.967a6.97 6.97 0 001.446-.8l1.829.737a.75.75 0 00.913-.328l1.5-2.598a.75.75 0 00-.18-.96l-1.553-1.21z',
  user: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z'
}
