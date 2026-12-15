import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const PII_KEYS_FILE = resolve(
  HERE,
  '..',
  'packages/core/src/utils/scrubPII.constant.ts'
)

export const TRACK_METHOD = 'track'

export const PROPERTIES_KEY = 'properties'

export const PII_KEYS_DECLARATION =
  /export const PII_KEYS\b[^=]*=\s*new Set\(\[([^\]]*)\]\)/u

export const QUOTED_KEY = /'([^']+)'/gu

export const LINE_COMMENT = /\/\/[^\n]*/gu

export const LIST_PUNCTUATION = /[\s,]/gu

export const UNREAD_SHOWN = 40

export const NON_ALPHANUMERIC = /[^a-z0-9]/gu

export const AMOUNT = 'amount'

export const ORIGIN_KEYS = Object.freeze([
  'distribution',
  'environment',
  'is_internal',
  'surface'
])

export const SNAKE_CASE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u

export const TYPE_WRAPPERS = new Set([
  'ChainExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion'
])
