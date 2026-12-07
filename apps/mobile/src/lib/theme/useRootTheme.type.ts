import type { StyleProp, ViewStyle } from 'react-native'

/** The status bar's glyphs: dark over a light theme, light over a dark one. */
export type StatusBarStyleType = 'dark' | 'light'

export interface IUseRootThemeResult {
  contentBackgroundColor: string
  contentStyle: ViewStyle
  statusBarStyle: StatusBarStyleType
  /** The root frame: full size, carrying the active theme's variables. */
  themeStyle: StyleProp<ViewStyle>
}
