import type { SERVICE_ERROR_CODE_ENUM } from '#src/errors/serviceError.constant'

export type ServiceErrorCodeType =
  (typeof SERVICE_ERROR_CODE_ENUM)[keyof typeof SERVICE_ERROR_CODE_ENUM]
