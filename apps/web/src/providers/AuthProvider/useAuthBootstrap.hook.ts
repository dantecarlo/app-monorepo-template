'use client'

import { useEffect } from 'react'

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
    setStatus({ status: 'loading' })

    void gateway.getSession().then((session) => {
      setSession({ session })
      setStatus({
        status: session ? 'authenticated' : 'unauthenticated'
      })
    })

    const sub = gateway.onAuthStateChange({
      onChange: ({ session }) => {
        setSession({ session })
        setStatus({
          status: session ? 'authenticated' : 'unauthenticated'
        })
      }
    })

    return () => {
      sub.unsubscribe()
    }
  }, [gateway, setSession, setStatus])
}
