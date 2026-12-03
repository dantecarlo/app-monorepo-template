import type {
  AppError,
  IAppErrorParams
} from '#src/errors/AppError.helper'

/** The AppError a domain names for a failed query: its code and its catalog key. */
export type RunQueryErrorDescriptorType = Pick<
  IAppErrorParams,
  'code' | 'messageKey'
>

/** Picks the AppError from the source's error, for a domain whose failures read differently. */
export type RunQueryErrorClassifierType = (params: {
  error: unknown
}) => AppError

/**
 * What a source answers: a table query, an RPC, an auth call, an edge
 * function, or a domain's own source helper.
 */
export interface IQueryAnswer<TData> {
  data: TData
  error: unknown
}

export interface IRunQueryParams<TData> {
  error: RunQueryErrorClassifierType | RunQueryErrorDescriptorType
  query: PromiseLike<IQueryAnswer<TData>>
}

export interface IRunCallParams<TData> {
  /** A port's promise: it resolves to the data, or rejects. */
  call: PromiseLike<TData>
}
