import type { ReactNode } from 'react'

import type { IToast } from '@/constants/toast.type'
import type { AppQueryClientType } from '@/lib/query/appQueryClient.type'

/** A toast a mutation raises: its message and its variant. */
export type AppQueryNoticeType = Omit<IToast, 'id'>

/** Where a mutation's toasts go: the root binds it to the toast store. */
export type AppQueryNotifyType = ({
  message,
  variant
}: AppQueryNoticeType) => void

export interface IAppQueryProviderProps {
  children: ReactNode
  /** The client the tree's queries and mutations are cached in. */
  client: AppQueryClientType
  /** The notifier every mutation below hands its toasts to. */
  notify: AppQueryNotifyType
}
