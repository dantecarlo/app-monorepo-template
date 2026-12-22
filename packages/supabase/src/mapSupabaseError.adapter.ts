import {
  type IServiceErrorMapper,
  SERVICE_ERROR_CODE,
  type ServiceErrorCodeType
} from '@app/core'

import {
  HTTP_STATUS_FORBIDDEN,
  HTTP_STATUS_NOT_FOUND,
  HTTP_STATUS_SERVER_MIN,
  POSTGREST_DETAILS_FIELD,
  POSTGREST_HINT_FIELD
} from '#src/mapSupabaseError.constant'
import type { IPostgrestErrorLike } from '#src/mapSupabaseError.type'

const isPostgrestErrorLike = (
  value: unknown
): value is IPostgrestErrorLike => {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.message === 'string' &&
    typeof candidate.code === 'string' &&
    POSTGREST_DETAILS_FIELD in candidate &&
    POSTGREST_HINT_FIELD in candidate
  )
}

const codeFromHttpStatus = ({
  status
}: {
  status: number | undefined
}): ServiceErrorCodeType | null => {
  if (status === undefined) return null
  if (status === HTTP_STATUS_FORBIDDEN) return SERVICE_ERROR_CODE.FORBIDDEN
  if (status === HTTP_STATUS_NOT_FOUND) return SERVICE_ERROR_CODE.NOT_FOUND
  if (status >= HTTP_STATUS_SERVER_MIN)
    return SERVICE_ERROR_CODE.SERVER_ERROR
  return null
}

export const mapSupabaseError: IServiceErrorMapper = {
  mapError: ({ error }) => {
    if (!isPostgrestErrorLike(error)) return null
    return (
      codeFromHttpStatus({ status: error.status }) ??
      SERVICE_ERROR_CODE.UNKNOWN
    )
  }
}
