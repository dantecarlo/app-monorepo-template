'use client'

import type { JSX } from 'react'

import type { IThemeProviderProps } from '@/providers/ThemeProvider/ThemeProvider.type'
import { useThemeBootstrap } from '@/providers/ThemeProvider/useThemeBootstrap.hook'

export const ThemeProvider = ({
  children
}: IThemeProviderProps): JSX.Element => {
  useThemeBootstrap()
  return <>{children}</>
}
