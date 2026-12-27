import { QueryClient } from '@tanstack/react-query'

import { toAppQueryClient } from '@/lib/query/appQueryClient.adapter'
import { AppQueryProvider } from '@/lib/query/AppQueryProvider.provider'
import type { AppQueryNotifyType } from '@/lib/query/AppQueryProvider.type'
import { useToastStore } from '@/stores/toast.store'
import type {
  ICreateQueryWrapperParams,
  IQueryWrapperProps
} from '@/test/query.type'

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

const queueToast: AppQueryNotifyType = ({ message, variant }) =>
  useToastStore.getState().add({ message, variant })

/**
 * The wrapper of a render or a renderHook whose tree runs queries: the
 * app's AppQueryProvider over the client it is given, so a test of a hook
 * or a screen never reaches TanStack Query itself.
 */
export const createQueryWrapper = ({
  client = createTestQueryClient(),
  notify = queueToast
}: ICreateQueryWrapperParams = {}) => {
  const appClient = toAppQueryClient({ client })
  const QueryWrapper = ({ children }: IQueryWrapperProps) => (
    <AppQueryProvider client={appClient} notify={notify}>
      {children}
    </AppQueryProvider>
  )
  return QueryWrapper
}
