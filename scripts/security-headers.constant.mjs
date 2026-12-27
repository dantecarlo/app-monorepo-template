const ONE_YEAR_SECONDS = 31_536_000

// The sources of a `headers()` rule that match every path of the app.
export const EVERY_PATH_SOURCES = ['/:path*', '/(.*)', '/:path(.*)']

// The headers every response of the app carries, and the value each accepts:
// the minimums of the `security` skill. `accepts` reads the value whole;
// `maxAgeAtLeast` reads the seconds of its max-age.
export const REQUIRED_SECURITY_HEADERS = [
  {
    accepts: /^\s*\S/u,
    minimum: 'a value that restricts the APIs the app does not use',
    name: 'Permissions-Policy'
  },
  {
    accepts:
      /^\s*(?:no-referrer|same-origin|strict-origin|strict-origin-when-cross-origin)\s*$/iu,
    minimum: 'strict-origin-when-cross-origin, or a stricter policy',
    name: 'Referrer-Policy'
  },
  {
    maxAgeAtLeast: ONE_YEAR_SECONDS,
    minimum: `a max-age of at least ${ONE_YEAR_SECONDS} seconds`,
    name: 'Strict-Transport-Security'
  },
  {
    accepts: /^\s*nosniff\s*$/iu,
    minimum: 'nosniff',
    name: 'X-Content-Type-Options'
  },
  {
    accepts: /^\s*(?:deny|sameorigin)\s*$/iu,
    minimum: 'SAMEORIGIN or DENY',
    name: 'X-Frame-Options'
  }
]

export const MAX_AGE = /(?:^|;)\s*max-age\s*=\s*"?(?<seconds>\d+)"?\s*(?:;|$)/iu

export const HEADERS_KEY = 'headers'

export const HEADER_NAME_KEY = 'key'

export const HEADER_VALUE_KEY = 'value'

export const SOURCE_KEY = 'source'

// A rule that carries one of these applies to some requests only.
export const CONDITION_KEYS = ['has', 'missing']

export const HEADERS_GAP = Object.freeze({
  NO_RULES:
    'Sets no headers this check can follow. Write one `headers` function in ' +
    'the config object that returns the list of rules, a list written there ' +
    'or a constant that holds it',
  UNREADABLE: 'The file could not be read'
})
