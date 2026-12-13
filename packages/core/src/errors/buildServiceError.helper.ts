import { AppError } from '#src/errors/AppError.helper'
import type { IBuildServiceErrorParams } from '#src/errors/buildServiceError.type'
import {
  SERVICE_ERROR_CODE_ENUM,
  SERVICE_ERROR_MESSAGE_KEY_BY_CODE
} from '#src/errors/serviceError.constant'

export const buildServiceError = ({
  error,
  mapper
}: IBuildServiceErrorParams): AppError => {
  if (error instanceof AppError) return error

  if (mapper !== undefined) {
    const mapped = mapper.mapError({ error })
    if (mapped !== null) {
      return new AppError({
        cause: error,
        code: mapped,
        messageKey: SERVICE_ERROR_MESSAGE_KEY_BY_CODE[mapped]
      })
    }
  }

  return new AppError({
    cause: error,
    code: SERVICE_ERROR_CODE_ENUM.UNKNOWN,
    messageKey:
      SERVICE_ERROR_MESSAGE_KEY_BY_CODE[SERVICE_ERROR_CODE_ENUM.UNKNOWN]
  })
}
