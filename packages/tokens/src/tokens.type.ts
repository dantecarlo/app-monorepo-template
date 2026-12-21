import type { THEME, THEMES } from '#src/tokens.constant'

export type ThemeColorsType = (typeof THEMES)[ThemeEnumType]

export type ThemeEnumType = (typeof THEME)[keyof typeof THEME]
