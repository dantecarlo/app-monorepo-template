import type {
  IAppMutationErrorParams,
  IAppMutationMutateParams,
  IAppMutationSettledParams,
  IAppMutationSuccessParams
} from '@/lib/query/useAppMutation.type'

/** What a mutation runs on each outcome, each callback taking one object. */
export interface IMutationCallbacks<TParams, TResult> {
  onError: (params: IAppMutationErrorParams<TParams>) => void
  /** Left out, the query client's default onMutate stays. */
  onMutate?: (
    params: IAppMutationMutateParams<TParams>
  ) => Promise<void> | void
  onSettled: (params: IAppMutationSettledParams<TParams, TResult>) => void
  onSuccess: (
    params: IAppMutationSuccessParams<TParams, TResult>
  ) => Promise<void> | void
}
