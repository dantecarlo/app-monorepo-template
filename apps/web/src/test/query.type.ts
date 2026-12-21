import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import type { AppQueryNotifyType } from '@/lib/query/AppQueryProvider.type'

export interface IQueryWrapperProps {
  children: ReactNode
}

export interface ICreateQueryWrapperParams {
  /** The client the tree reads: a fresh test client by default. */
  client?: QueryClient
  /** Where its mutations' toasts go: the toast store, as at the root, by default. */
  notify?: AppQueryNotifyType
}
