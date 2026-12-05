import { buildServiceError } from '#src/errors/buildServiceError.helper'
import type { IRunCallParams } from '#src/errors/runQuery.type'

/**
 * The runner of a port call that resolves or rejects, such as the auth
 * gateway's: it starts the call inside its own `try`, resolves to the call's
 * value, or throws the AppError buildServiceError makes of a rejection or of
 * a throw before the call returned, so an AppError the port names passes
 * through unchanged.
 */
export const runCall = async <TData>({
  call
}: IRunCallParams<TData>): Promise<TData> => {
  try {
    return await call()
  } catch (rejection) {
    throw buildServiceError({ error: rejection })
  }
}
