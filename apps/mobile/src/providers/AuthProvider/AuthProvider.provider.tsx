import React, { Fragment } from 'react'

import type { IAuthProviderProps } from '@/providers/AuthProvider/AuthProvider.type'
import { useAuthBootstrap } from '@/providers/AuthProvider/useAuthBootstrap.hook'

export const AuthProvider = ({
  children,
  gateway
}: IAuthProviderProps) => {
  useAuthBootstrap({ gateway })
  return <Fragment>{children}</Fragment>
}
