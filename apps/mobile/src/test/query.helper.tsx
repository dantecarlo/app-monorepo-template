import { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { toAppQueryClient } from '@/lib/query/appQueryClient.adapter'
import { AppQueryProvider } from '@/lib/query/AppQueryProvider.component'

/**
 * A query client for one test: no query or mutation retries, so a failure
 * settles at once instead of after the app client's retry delay. A test
 * reads its caches; the tree receives it through createQueryWrapper.
 */
export const createTestQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false }
    }
  })

interface IQueryWrapperProps {
  children: ReactNode
}

export interface ICreateQueryWrapperParams {
  /** The client the tree reads: a fresh test client by default. */
  client?: QueryClient
}

/**
 * The wrapper of a render or a renderHook whose tree runs queries: the
 * app's AppQueryProvider over the client it is given, so a test of a hook
 * or a screen never reaches TanStack Query itself.
 */
export const createQueryWrapper = ({
  client = createTestQueryClient()
}: ICreateQueryWrapperParams = {}) => {
  const appClient = toAppQueryClient({ client })
  const QueryWrapper = ({ children }: IQueryWrapperProps) => (
    <AppQueryProvider client={appClient}>{children}</AppQueryProvider>
  )
  return QueryWrapper
}
