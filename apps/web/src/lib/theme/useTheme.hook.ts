'use client'

import { DEFAULT_THEME } from '@app/tokens'
import { createContext, useContext } from 'react'

import type { IUseThemeResult } from '@/lib/theme/useTheme.type'

// The controller of the nearest ThemeProvider; lib imports no store, so the
// provider fills it from the theme store. Outside any provider the default
// theme is read and a change is ignored.
export const ThemeControllerContext = createContext<IUseThemeResult>({
  setTheme: () => undefined,
  theme: DEFAULT_THEME
})

/** The theme controller the nearest ThemeProvider fills. */
export const useTheme = (): IUseThemeResult =>
  useContext(ThemeControllerContext)
