import { THEME, type ThemeEnumType } from '@app/tokens'
import type { ViewStyle } from 'react-native'

import type { StatusBarStyleType } from '@/lib/theme/useRootTheme.type'

/** The root frame fills the window, so the routes below it can. */
export const ROOT_FRAME_STYLE: ViewStyle = { flex: 1 }

// The status bar's text contrasts with each theme's background.
export const STATUS_BAR_STYLE_BY_THEME = {
  [THEME.DARK]: 'light',
  [THEME.LIGHT]: 'dark'
} as const satisfies Record<ThemeEnumType, StatusBarStyleType>
