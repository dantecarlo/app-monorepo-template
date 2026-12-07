'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import type { JSX } from 'react'

import { fromAppQueryClient } from '@/lib/query/appQueryClient.adapter'
import type { IAppQueryProviderProps } from '@/lib/query/AppQueryProvider.type'
import { AppQueryNotifierContext } from '@/lib/query/useAppQueryNotifier.hook'

/**
 * The query client of every block below it, and the notifier its mutations
 * hand their toasts to: the one place a tree meets the query library's
 * provider.
 */
export const AppQueryProvider = ({
  children,
  client,
  notify
}: IAppQueryProviderProps): JSX.Element => (
  <QueryClientProvider client={fromAppQueryClient({ client })}>
    <AppQueryNotifierContext value={notify}>
      {children}
    </AppQueryNotifierContext>
  </QueryClientProvider>
)
