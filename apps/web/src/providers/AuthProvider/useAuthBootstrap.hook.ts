'use client'

import { useEffect } from 'react'

import { AUTH_STATUS } from '@/constants/auth.constant'
import type { IUseAuthBootstrapParams } from '@/providers/AuthProvider/AuthProvider.type'
import { useAuthStore } from '@/stores/auth.store'

export const useAuthBootstrap = ({
  gateway
}: IUseAuthBootstrapParams): void => {
  const setSession = useAuthStore({
    select: ({ state }) => state.setSession
  })
  const setStatus = useAuthStore({
    select: ({ state }) => state.setStatus
  })

  useEffect(() => {
    setStatus({ status: AUTH_STATUS.LOADING })

    void gateway.getSession().then((session) => {
      setSession({ session })
      setStatus({
        status: session
          ? AUTH_STATUS.AUTHENTICATED
          : AUTH_STATUS.UNAUTHENTICATED
      })
    })

    const sub = gateway.onAuthStateChange({
      onChange: ({ session }) => {
        setSession({ session })
        setStatus({
          status: session
            ? AUTH_STATUS.AUTHENTICATED
            : AUTH_STATUS.UNAUTHENTICATED
        })
      }
    })

    return () => {
      sub.unsubscribe()
    }
  }, [gateway, setSession, setStatus])
}
