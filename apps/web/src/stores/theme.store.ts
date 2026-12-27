import { DEFAULT_THEME, type ThemeEnumType } from '@app/tokens'

import type { IThemeState } from '@/constants/theme.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

export const selectTheme = ({
  state
}: {
  state: IThemeState
}): ThemeEnumType => state.theme
export const selectSetTheme = ({ state }: { state: IThemeState }) =>
  state.setTheme

// ---------------------------------------------------------------------------
// Store — current theme only. Persistence is the NEXT_THEME cookie (written by
// useTheme) so the server layout can render the right data-theme on first
// paint; localStorage would be invisible to SSR and reintroduce a flash.
// ---------------------------------------------------------------------------

export const useThemeStore = createAppStore<IThemeState>({
  initializer: ({ set }) => ({
    setTheme({ theme }) {
      set({ theme })
    },
    theme: DEFAULT_THEME
  })
})
