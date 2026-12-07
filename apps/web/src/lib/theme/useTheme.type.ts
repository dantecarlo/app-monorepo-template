import type { ThemeEnumType } from '@app/tokens'

// The theme controller: the active theme and the change that repaints and
// persists it. providers/ThemeProvider fills it from the theme store.
export interface IUseThemeResult {
  setTheme: (theme: ThemeEnumType) => void
  theme: ThemeEnumType
}
