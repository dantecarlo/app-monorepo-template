import { DEFAULT_THEME, THEME, ThemeEnumType, THEMES } from '@app/tokens'
import { useColorScheme } from 'nativewind'

import type { IUseThemeTokensResult } from '@/lib/theme/useThemeTokens.type'

/**
 * Reactive theme accessor for StyleSheet consumers. Most mobile components
 * read @app/tokens objects into StyleSheet.create rather than using NativeWind
 * `dark:` classes, so this hook returns themes[active] and re-renders when the
 * NativeWind color scheme flips.
 */
export const useThemeTokens = (): IUseThemeTokensResult => {
  const { colorScheme } = useColorScheme()
  const theme: ThemeEnumType =
    colorScheme === THEME.LIGHT ? THEME.LIGHT : DEFAULT_THEME

  return { colors: THEMES[theme], theme }
}
