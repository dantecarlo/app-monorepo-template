import { AppError } from '@app/core'

import type { IResolveErrorMessageParams } from '@/lib/query/resolveErrorMessage.type'

export const resolveErrorMessage = ({
  error,
  errorMessage,
  fallback,
  hasKey,
  translate
}: IResolveErrorMessageParams): string => {
  if (errorMessage) return errorMessage

  if (
    error instanceof AppError &&
    error.messageKey &&
    hasKey({ key: error.messageKey })
  ) {
    return translate({ key: error.messageKey })
  }

  if (error instanceof Error && error.message) return error.message

  return fallback
}
