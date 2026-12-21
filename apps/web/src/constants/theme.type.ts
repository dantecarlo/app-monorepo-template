import type { ThemeEnumType } from '@app/tokens'

// The state of the theme store.
export interface IThemeState {
  setTheme: ({ theme }: { theme: ThemeEnumType }) => void
  theme: ThemeEnumType
}
