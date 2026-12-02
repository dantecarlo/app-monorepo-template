// ---------------------------------------------------------------------------
// analytics-property.detect — reads the literal property keys of a product
// event and decides which ones the analytics standard refuses, shared by the
// ESLint rules and their RuleTester suite (docs/analytics.md § Enforcement
// and § Privacy).
//
// A call is `<anything>.track({ ..., properties: { <keys> } })`. Only a key
// written as an identifier or a string literal is read: a spread, a computed
// key or a properties object passed as a variable is invisible to one file.
//
// The PII list has one owner, PII_KEYS in
// packages/core/src/utils/scrubPII.helper.ts. It is read from that
// source at load and normalised as scrubPII normalises it, so the rule and the
// scrub cannot disagree. A raw amount is refused beside it: the scrub leaves
// `amount` unmasked by design, and the standard never sends one.
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PII_KEYS_FILE = resolve(
  HERE,
  '..',
  'packages/core/src/utils/scrubPII.helper.ts'
)

const TRACK_METHOD = 'track'
const PROPERTIES_KEY = 'properties'

const PII_KEYS_DECLARATION =
  /export const PII_KEYS\b[^=]*=\s*new Set\(\[([^\]]*)\]\)/u
const QUOTED_KEY = /'([^']+)'/gu
const LINE_COMMENT = /\/\/[^\n]*/gu
const LIST_PUNCTUATION = /[\s,]/gu
const UNREAD_SHOWN = 40
const NON_ALPHANUMERIC = /[^a-z0-9]/gu

const AMOUNT = 'amount'

export const ORIGIN_KEYS = Object.freeze([
  'distribution',
  'environment',
  'is_internal',
  'surface'
])

const SNAKE_CASE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u

export const normalizeKey = (key) =>
  key.toLowerCase().replace(NON_ALPHANUMERIC, '')

export const readPiiKeys = ({ file, source }) => {
  const list = PII_KEYS_DECLARATION.exec(source)?.[1] ?? ''
  const entries = list.replace(LINE_COMMENT, '')
  const keys = [...entries.matchAll(QUOTED_KEY)].map(([, key]) => key)
  const unread = entries
    .replace(QUOTED_KEY, '')
    .replace(LIST_PUNCTUATION, '')
  if (unread !== '') {
    throw new Error(
      `analytics-property.detect: PII_KEYS in ${file} holds an entry that is not a single-quoted key (${unread.slice(0, UNREAD_SHOWN)}). ` +
        'A list read in part silently drops keys from local/no-analytics-pii-property.'
    )
  }
  if (keys.length === 0) {
    throw new Error(
      `analytics-property.detect: no key read from PII_KEYS in ${file}. ` +
        'An empty list silently disables local/no-analytics-pii-property.'
    )
  }
  return keys
}

export const ANALYTICS_PII_KEYS = Object.freeze(
  readPiiKeys({
    file: PII_KEYS_FILE,
    source: readFileSync(PII_KEYS_FILE, 'utf8')
  })
)

const NORMALIZED_PII_KEYS = new Set(ANALYTICS_PII_KEYS.map(normalizeKey))

export const isPiiPropertyKey = ({ key, piiKeys = null }) => {
  const normalized = normalizeKey(key)
  const listed =
    piiKeys === null
      ? NORMALIZED_PII_KEYS
      : new Set(piiKeys.map(normalizeKey))
  return listed.has(normalized) || normalized.endsWith(AMOUNT)
}

export const isSnakeCaseKey = ({ key }) => SNAKE_CASE.test(key)

export const isOriginKey = ({ key }) => ORIGIN_KEYS.includes(key)

const keyNameOf = (property) => {
  if (property.type !== 'Property' || property.computed) return null
  if (property.key.type === 'Identifier') return property.key.name
  if (
    property.key.type === 'Literal' &&
    typeof property.key.value === 'string'
  )
    return property.key.value
  return null
}

const TYPE_WRAPPERS = new Set([
  'ChainExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion'
])

// The expression under any cast, satisfies, non-null assertion or optional
// chain.
const unwrap = (node) =>
  node && TYPE_WRAPPERS.has(node.type) ? unwrap(node.expression) : node

// The object literals an expression can evaluate to: itself, or each branch
// of a conditional or a logical expression.
const objectsOf = (node) => {
  const value = unwrap(node)
  if (value?.type === 'ObjectExpression') return [value]
  if (value?.type === 'ConditionalExpression')
    return [...objectsOf(value.consequent), ...objectsOf(value.alternate)]
  if (value?.type === 'LogicalExpression')
    return [...objectsOf(value.left), ...objectsOf(value.right)]
  return []
}

const isTrackName = (node) =>
  (node.type === 'Identifier' && node.name === TRACK_METHOD) ||
  (node.type === 'Literal' && node.value === TRACK_METHOD)

// `track(`, `x.track(`, `x?.track(` and `x['track'](`.
const isTrackCall = (node) => {
  const callee = unwrap(node.callee)
  if (callee.type === 'Identifier') return callee.name === TRACK_METHOD
  if (callee.type !== 'MemberExpression') return false
  return callee.computed
    ? callee.property.type === 'Literal' && isTrackName(callee.property)
    : isTrackName(callee.property)
}

// The literal keys of the properties objects of a track call, each with the
// node to report on, through any cast and either branch of a conditional.
// Any other call, or a properties value that is no object literal, yields
// none.
export const trackPropertyKeys = ({ node }) => {
  if (!isTrackCall(node)) return []
  return objectsOf(node.arguments[0]).flatMap((params) => {
    const properties = params.properties.find(
      (entry) => keyNameOf(entry) === PROPERTIES_KEY
    )
    return objectsOf(properties?.value).flatMap((object) =>
      object.properties.flatMap((entry) => {
        const key = keyNameOf(entry)
        return key === null ? [] : [{ key, node: entry.key }]
      })
    )
  })
}
