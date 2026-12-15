/** The sign-in failures the app's auth gateways name, as AppError codes. */
export enum SignInFailureEnum {
  EMAIL_NOT_CONFIRMED = 'EMAIL_NOT_CONFIRMED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  NOT_CONFIGURED = 'NOT_CONFIGURED',
  RATE_LIMITED = 'RATE_LIMITED'
}
