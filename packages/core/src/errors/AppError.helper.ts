import { APP_ERROR_NAME } from '#src/errors/AppError.constant'
import type { IAppErrorParams } from '#src/errors/AppError.type'

export class AppError extends Error {
  readonly code: string
  readonly messageKey?: string

  constructor({ cause, code, messageKey }: IAppErrorParams) {
    super(code)
    this.name = APP_ERROR_NAME
    this.code = code
    this.messageKey = messageKey

    if (cause !== undefined) {
      ;(this as unknown as { cause: unknown }).cause = cause
    }

    Object.setPrototypeOf(this, AppError.prototype)
  }
}
