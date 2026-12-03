import { AppError } from '#src/errors/AppError.helper'
import { runCall } from '#src/errors/runCall.helper'
import type {
  IRunQueryParams,
  RunQueryErrorClassifierType,
  RunQueryErrorDescriptorType
} from '#src/errors/runQuery.type'

const toAppError = ({
  cause,
  error
}: {
  cause: unknown
  error: RunQueryErrorClassifierType | RunQueryErrorDescriptorType
}): AppError =>
  typeof error === 'function'
    ? error({ error: cause })
    : new AppError({ ...error, cause })

/**
 * The one runner of an answer `{ data, error }`: it returns the data, or
 * throws the AppError the descriptor or classifier names, with the source's
 * error as its cause. A query that rejects instead of answering throws the
 * AppError runCall makes of the rejection.
 */
export const runQuery = async <TData>({
  error,
  query
}: IRunQueryParams<TData>): Promise<TData> => {
  const answer = await runCall({ call: query })
  if (answer.error !== null && answer.error !== undefined) {
    throw toAppError({ cause: answer.error, error })
  }
  return answer.data
}
