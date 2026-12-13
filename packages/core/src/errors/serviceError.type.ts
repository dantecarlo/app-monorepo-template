import type { SERVICE_ERROR_CODE } from '#src/errors/serviceError.constant'

export type ServiceErrorCodeType =
  (typeof SERVICE_ERROR_CODE)[keyof typeof SERVICE_ERROR_CODE]
