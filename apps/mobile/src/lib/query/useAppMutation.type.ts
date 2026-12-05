import type { AppQueryKeyType } from '@/lib/query/queryKey.type'
import type { AppQueryAdapterType } from '@/lib/query/useAppQuery.type'

/** A mutation key, built with toQueryKey: it names the mutation, so a hook can tell it runs. */
export type AppMutationKeyType = AppQueryKeyType

/** What a failed mutation hands the caller's onError. */
export interface IAppMutationErrorParams<TParams> {
  error: Error
  params: TParams
}

/** What a mutation hands the caller's onMutate, before the mutation runs. */
export interface IAppMutationMutateParams<TParams> {
  params: TParams
}

/** What a settled mutation hands the caller's onSettled, after either outcome. */
export interface IAppMutationSettledParams<TParams, TResult> {
  error: Error | null
  params: TParams
  result: TResult | undefined
}

/** What a successful mutation hands the caller's onSuccess. */
export interface IAppMutationSuccessParams<TParams, TResult> {
  params: TParams
  result: TResult
}

/**
 * What a mutation runs, the keys it refreshes once it succeeds, and what it
 * does before and once it settles. An option left out keeps the query
 * client's default.
 */
export interface IAppMutationParams<TParams, TDto, TResult = TDto> {
  /** Maps the service's DTO to what the caller and the view read. */
  adapter?: AppQueryAdapterType<TDto, TResult>
  /** Override the default error toast message */
  errorMessage?: string
  /** How long a settled mutation with no observer stays cached, in ms. */
  gcTime?: number
  /** The keys whose queries it marks stale and refetches once it succeeds. */
  invalidates?: readonly AppQueryKeyType[]
  key: AppMutationKeyType
  /** The service call, with the params mutate is handed. */
  mutation: (params: TParams) => Promise<TDto>
  onError?: (params: IAppMutationErrorParams<TParams>) => void
  /** Runs before the mutation, which waits for the promise it returns. */
  onMutate?: (
    params: IAppMutationMutateParams<TParams>
  ) => Promise<void> | void
  onSettled?: (params: IAppMutationSettledParams<TParams, TResult>) => void
  onSuccess?: (params: IAppMutationSuccessParams<TParams, TResult>) => void
  /** Optional success toast message */
  successMessage?: string
}

/** What one call of mutate runs once that call settles. */
export interface IAppMutateCallbacks {
  onSettled?: () => void
}

/**
 * What a component reads from a mutation, and nothing of the library under
 * it. It is the same object across renders while none of its fields changed.
 */
export interface IAppMutationResult<TParams, TResult> {
  data: TResult | undefined
  error: Error | null
  isError: boolean
  isPending: boolean
  isSuccess: boolean
  /** Runs the mutation with its params, and the callbacks of this call. */
  mutate: (params: TParams, callbacks?: IAppMutateCallbacks) => void
  /** Clears the outcome, and the params with it. */
  reset: () => void
}
