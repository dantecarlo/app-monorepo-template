'use client'

import { THEME } from '@app/tokens'
import { useCallback } from 'react'

import type { IUseThemeToggleResult } from '@/components/ui/ThemeToggle/ThemeToggle.type'
import { useTheme } from '@/lib/theme/useTheme.hook'

// Bridges the boolean Toggle contract to the theme controller: the switch is
// "on" when the active theme is light, and flipping it maps back to the
// matching THEME value.
export const useThemeToggle = (): IUseThemeToggleResult => {
  const { setTheme, theme } = useTheme()

  const onValueChange = useCallback(
    (next: boolean) => {
      setTheme(next ? THEME.LIGHT : THEME.DARK)
    },
    [setTheme]
  )

  return { isLight: theme === THEME.LIGHT, onValueChange }
}
