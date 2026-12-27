'use client'

import {
  keepPreviousData as keepPreviousDataPlaceholder,
  skipToken,
  useQuery
} from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'

import { omitUndefined } from '@/lib/query/omitUndefined.helper'
import type {
  IAppQueryParams,
  IAppQueryResult
} from '@/lib/query/useAppQuery.type'

/**
 * A query cached under its key, run through the service call it is handed,
 * and mapped by its adapter before the view reads it. A query passed as
 * undefined does not run, and its refetch runs nothing. A failure queues no
 * toast: the screen that runs the query shows it, in its ErrorState or
 * AsyncBoundary (code-standards §19), and the query cache reports it once.
 * It returns only the fields of IAppQueryResult, so no caller reads the
 * library's own, and the same object while none of them changed.
 */
export const useAppQuery = <TDto, TView = TDto>({
  adapter,
  keepPreviousData,
  key,
  networkMode,
  query,
  retry,
  staleTime
}: IAppQueryParams<TDto, TView>): IAppQueryResult<TView> => {
  // The library calls select with the data alone; it stays unset while no
  // adapter is given. The adapter is defined whenever select runs.
  const toView = useCallback(
    (dto: TDto) => adapter?.({ dto }) as TView,
    [adapter]
  )
  const select = adapter ? toView : undefined

  const {
    data,
    error,
    isError,
    isFetching,
    isLoading,
    isSuccess,
    refetch: refetchQuery
  } = useQuery<TDto, Error, TView>({
    ...omitUndefined({ networkMode, retry, select, staleTime }),
    ...(keepPreviousData
      ? { placeholderData: keepPreviousDataPlaceholder }
      : {}),
    queryFn: query ?? skipToken,
    queryKey: key
  })

  const isHeld = query === undefined
  const refetch = useCallback(async () => {
    if (isHeld) return
    await refetchQuery()
  }, [isHeld, refetchQuery])

  return useMemo(
    () => ({
      data,
      error,
      isError,
      isFetching,
      isLoading,
      isSuccess,
      refetch
    }),
    [data, error, isError, isFetching, isLoading, isSuccess, refetch]
  )
}
