import type { MutationOptions } from '@tanstack/react-query'

import type { IMutationCallbacks } from '@/lib/query/mutationCallbacks.type'

/**
 * The callbacks of a mutation as TanStack Query calls them, built from ones
 * that each take a single object. The library calls onError(error, params),
 * onMutate(params), onSettled(result, error, params) and onSuccess(result,
 * params), each with its own arguments after those: this is the one place
 * that meets that signature, reading each argument list as one tuple. An
 * onMutate left out stays out.
 */
export const toMutationCallbacks = <TParams, TResult>({
  onError,
  onMutate,
  onSettled,
  onSuccess
}: IMutationCallbacks<TParams, TResult>): Pick<
  MutationOptions<TResult, Error, TParams>,
  'onError' | 'onMutate' | 'onSettled' | 'onSuccess'
> => {
  const callbacks: MutationOptions<TResult, Error, TParams> = {
    onError: (...[error, params]) => onError({ error, params }),
    onSettled: (...[result, error, params]) =>
      onSettled({ error, params, result }),
    onSuccess: (...[result, params]) => onSuccess({ params, result })
  }
  const mutateCallback: MutationOptions<TResult, Error, TParams> = {
    onMutate: (params: TParams) => onMutate?.({ params })
  }
  return onMutate ? { ...callbacks, ...mutateCallback } : callbacks
}
