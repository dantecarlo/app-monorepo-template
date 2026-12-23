export const TURNSTILE_SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export const TURNSTILE_SECRET_FIELD = 'secret'

export const TURNSTILE_RESPONSE_FIELD = 'response'

export const TURNSTILE_REMOTE_IP_FIELD = 'remoteip'

export const CF_ORIGIN_SECRET_HEADER = 'x-cf-origin-secret'

export const PRODUCTION_ENV = 'production'

export const MISSING_SECRET_PRODUCTION_ERROR =
  'turnstile-secret-not-configured'

// The siteverify answer's field that lists why a token failed.
export const TURNSTILE_ERROR_CODES_FIELD = 'error-codes'

export const TURNSTILE_SITEVERIFY_METHOD = 'POST'

export const TURNSTILE_MISSING_SECRET_LOG =
  '[turnstile] TURNSTILE_SECRET_KEY is not configured in production; failing closed.'
