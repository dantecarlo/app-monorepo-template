import { sanitizeQueryKey } from '@app/core'
import {
  MutationCache,
  QueryCache,
  QueryClient
} from '@tanstack/react-query'

import { toAppQueryClient } from '@/lib/query/appQueryClient.adapter'
import type { AppQueryClientType } from '@/lib/query/appQueryClient.type'
import {
  QUERY_ERROR_SOURCE,
  STALE_TIME_MS
} from '@/lib/query/createQueryClient.constant'
import type { ICreateQueryClientParams } from '@/lib/query/createQueryClient.type'
import { structuralQueryKeySegments } from '@/lib/query/queryKeys.constant'

export const createQueryClient = ({
  onCaptureError = () => undefined
}: ICreateQueryClientParams = {}): AppQueryClientType =>
  toAppQueryClient({
    client: new QueryClient({
      defaultOptions: {
        mutations: {
          retry: 0
        },
        queries: {
          refetchOnWindowFocus: true,
          retry: 1,
          staleTime: STALE_TIME_MS
        }
      },
      mutationCache: new MutationCache({
        onError: (error) => {
          onCaptureError({
            ctx: { source: QUERY_ERROR_SOURCE.MUTATION_CACHE },
            error
          })
        }
      }),
      queryCache: new QueryCache({
        // The cache calls onError with the error and the query as two
        // arguments: they arrive here as one list.
        onError: (...[error, query]) => {
          onCaptureError({
            ctx: {
              queryKey: sanitizeQueryKey({
                queryKey: query.queryKey,
                structuralSegments: structuralQueryKeySegments
              }),
              source: QUERY_ERROR_SOURCE.QUERY_CACHE
            },
            error
          })
        }
      })
    })
  })
