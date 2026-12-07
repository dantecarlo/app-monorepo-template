'use client'

import { createContext, useContext } from 'react'

import type { AppQueryNotifyType } from '@/lib/query/AppQueryProvider.type'

// The notifier of the nearest AppQueryProvider; lib imports no store, so the
// root hands it the toast store's add. Outside any provider a notice is
// ignored.
export const AppQueryNotifierContext = createContext<AppQueryNotifyType>(
  () => undefined
)

/** The notifier the nearest AppQueryProvider was given. */
export const useAppQueryNotifier = (): AppQueryNotifyType =>
  useContext(AppQueryNotifierContext)
