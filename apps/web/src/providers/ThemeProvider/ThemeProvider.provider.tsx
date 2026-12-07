'use client'

import type { JSX } from 'react'

import { ThemeControllerContext } from '@/lib/theme/useTheme.hook'
import type { IThemeProviderProps } from '@/providers/ThemeProvider/ThemeProvider.type'
import { useThemeBootstrap } from '@/providers/ThemeProvider/useThemeBootstrap.hook'
import { useThemeController } from '@/providers/ThemeProvider/useThemeController.hook'

export const ThemeProvider = ({
  children
}: IThemeProviderProps): JSX.Element => {
  useThemeBootstrap()
  const controller = useThemeController()
  return (
    <ThemeControllerContext value={controller}>
      {children}
    </ThemeControllerContext>
  )
}
