import { THEME_VARS } from '@app/tokens'
import { vars } from 'nativewind'

import {
  ROOT_FRAME_STYLE,
  STATUS_BAR_STYLE_BY_THEME
} from '@/lib/theme/useRootTheme.constant'
import type { IUseRootThemeResult } from '@/lib/theme/useRootTheme.type'
import { useThemeTokens } from '@/lib/theme/useThemeTokens.hook'

/**
 * Root-shell theme values: the StatusBar glyph style, the navigator content
 * background and the content style _layout hands the Stack, and the frame
 * style that declares the active theme's `--c-*` variables (THEME_VARS from
 * @app/tokens, through NativeWind's vars()) for every route below it. All
 * follow the active theme, so the app frame flips with it. The navigator's
 * style is theme wiring the router takes as an option, so it lives here and
 * not in the route file, which only positions.
 */
export const useRootTheme = (): IUseRootThemeResult => {
  const { colors, theme } = useThemeTokens()

  return {
    contentBackgroundColor: colors.bg.base,
    contentStyle: { backgroundColor: colors.bg.base },
    statusBarStyle: STATUS_BAR_STYLE_BY_THEME[theme],
    themeStyle: [ROOT_FRAME_STYLE, vars(THEME_VARS[theme])]
  }
}
