import type { AppError } from '#src/errors/AppError.helper'
import type { IAppErrorParams } from '#src/errors/AppError.type'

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
  /** Starts the query: the runner calls it, so a throw before it answers is caught too. */
  query: () => PromiseLike<IQueryAnswer<TData>>
}

export interface IRunCallParams<TData> {
  /**
   * Starts a port's call, which resolves to the data or rejects: the runner
   * calls it, so a throw before it returns a promise is caught too.
   */
  call: () => PromiseLike<TData>
}
