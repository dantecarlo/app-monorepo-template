'use client'

import type { JSX } from 'react'

import type { IAuthProviderProps } from '@/providers/AuthProvider/AuthProvider.type'
import { useAuthBootstrap } from '@/providers/AuthProvider/useAuthBootstrap.hook'

export const AuthProvider = ({
  children,
  gateway
}: IAuthProviderProps): JSX.Element => {
  useAuthBootstrap({ gateway })
  return <>{children}</>
}
