'use client'

import { type ThemeEnumType } from '@app/tokens'
import { useCallback, useMemo } from 'react'

import { preferenceCookie } from '@/helpers/preferenceCookie.constant'
import {
  THEME_ATTRIBUTE,
  THEME_COOKIE_MAX_AGE_SECONDS,
  THEME_COOKIE_NAME
} from '@/lib/theme/theme.constant'
import type { IUseThemeResult } from '@/lib/theme/useTheme.type'
import {
  selectSetTheme,
  selectTheme,
  useThemeStore
} from '@/stores/theme.store'

/**
 * The theme controller ThemeProvider hands lib/theme. `setTheme` performs a
 * pure CSS-var flip: it sets the data-theme attribute on <html>, writes the
 * NEXT_THEME cookie so the no-flash head script resolves the same theme on the
 * next load, and updates the store — no router.refresh, no reload.
 */
export const useThemeController = (): IUseThemeResult => {
  const theme = useThemeStore({ select: selectTheme })
  const setThemeState = useThemeStore({ select: selectSetTheme })

  const setTheme = useCallback(
    (next: ThemeEnumType) => {
      document.documentElement.setAttribute(THEME_ATTRIBUTE, next)
      document.cookie = preferenceCookie({
        maxAgeSeconds: THEME_COOKIE_MAX_AGE_SECONDS,
        name: THEME_COOKIE_NAME,
        value: next
      })
      setThemeState({ theme: next })
    },
    [setThemeState]
  )

  return useMemo(() => ({ setTheme, theme }), [setTheme, theme])
}
