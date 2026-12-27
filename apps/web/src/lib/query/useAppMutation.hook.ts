'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { TOAST_VARIANT } from '@/constants/toast.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { toMutationCallbacks } from '@/lib/query/mutationCallbacks.adapter'
import { omitUndefined } from '@/lib/query/omitUndefined.helper'
import { resolveErrorMessage } from '@/lib/query/resolveErrorMessage.helper'
import type {
  IAppMutationParams,
  IAppMutationResult
} from '@/lib/query/useAppMutation.type'
import { GENERIC_ERROR_KEY } from '@/lib/query/useAppQuery.constant'
import { useAppQueryNotifier } from '@/lib/query/useAppQueryNotifier.hook'

/**
 * A mutation cached under its key, run through the service call it is
 * handed and mapped by its adapter. Once it succeeds, every key it
 * invalidates is refreshed before the success toast and the caller's
 * onSuccess run; a failure refreshes none and is an error toast with the
 * resolved message, each toast handed to the notifier of the nearest
 * AppQueryProvider. It returns only the fields of IAppMutationResult, so no
 * caller reads the library's own, and the same object while none of them
 * changed.
 */
export const useAppMutation = <TParams, TDto, TResult = TDto>({
  adapter,
  errorMessage,
  gcTime,
  invalidates,
  key,
  mutation,
  onError,
  onMutate,
  onSettled,
  onSuccess,
  successMessage
}: IAppMutationParams<TParams, TDto, TResult>): IAppMutationResult<
  TParams,
  TResult
> => {
  const notify = useAppQueryNotifier()
  const { has, t } = useAppTranslator()
  const client = useQueryClient()

  const { data, error, isError, isPending, isSuccess, mutate, reset } =
    useMutation<TResult, Error, TParams>({
      ...omitUndefined({ gcTime }),
      mutationFn: async (params) => {
        const dto = await mutation(params)
        return adapter ? adapter({ dto }) : (dto as unknown as TResult)
      },
      mutationKey: key,
      ...toMutationCallbacks<TParams, TResult>({
        onError: ({ error: failure, params }) => {
          const message = resolveErrorMessage({
            error: failure,
            errorMessage,
            fallback: t({ key: GENERIC_ERROR_KEY }),
            hasKey: ({ key: messageKey }) => has(messageKey),
            translate: ({ key: messageKey }) =>
              has(messageKey) ? t({ key: messageKey }) : messageKey
          })
          notify({ message, variant: TOAST_VARIANT.ERROR })
          onError?.({ error: failure, params })
        },
        onMutate,
        onSettled: ({ error: failure, params, result }) =>
          onSettled?.({ error: failure, params, result }),
        onSuccess: async ({ params, result }) => {
          await Promise.all(
            (invalidates ?? []).map((queryKey) =>
              client.invalidateQueries({ queryKey })
            )
          )
          if (successMessage) {
            notify({
              message: successMessage,
              variant: TOAST_VARIANT.SUCCESS
            })
          }
          onSuccess?.({ params, result })
        }
      })
    })

  return useMemo(
    () => ({ data, error, isError, isPending, isSuccess, mutate, reset }),
    [data, error, isError, isPending, isSuccess, mutate, reset]
  )
}
