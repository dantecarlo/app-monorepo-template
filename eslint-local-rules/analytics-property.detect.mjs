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
// packages/core/src/utils/scrubPII.constant.ts. It is read from that
// source at load and normalised as scrubPII normalises it, so the rule and the
// scrub cannot disagree. A raw amount is refused beside it: the scrub leaves
// `amount` unmasked by design, and the standard never sends one.
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs'
import {
  AMOUNT,
  LINE_COMMENT,
  LIST_PUNCTUATION,
  NON_ALPHANUMERIC,
  ORIGIN_KEYS,
  PII_KEYS_DECLARATION,
  PII_KEYS_FILE,
  PROPERTIES_KEY,
  QUOTED_KEY,
  SNAKE_CASE,
  TRACK_METHOD,
  TYPE_WRAPPERS,
  UNREAD_SHOWN
} from './analytics-property.constant.mjs'
export { ORIGIN_KEYS } from './analytics-property.constant.mjs'

export const normalizeKey = ({ key }) =>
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

export const analyticsPiiKeys = Object.freeze(
  readPiiKeys({
    file: PII_KEYS_FILE,
    source: readFileSync(PII_KEYS_FILE, 'utf8')
  })
)

const normalizedPiiKeys = new Set(
  analyticsPiiKeys.map((key) => normalizeKey({ key }))
)

export const isPiiPropertyKey = ({ key, piiKeys = null }) => {
  const normalized = normalizeKey({ key })
  const listed =
    piiKeys === null
      ? normalizedPiiKeys
      : new Set(piiKeys.map((key) => normalizeKey({ key })))
  return listed.has(normalized) || normalized.endsWith(AMOUNT)
}

export const isSnakeCaseKey = ({ key }) => SNAKE_CASE.test(key)

export const isOriginKey = ({ key }) => ORIGIN_KEYS.includes(key)

const keyNameOf = ({ property }) => {
  if (property.type !== 'Property' || property.computed) return null
  if (property.key.type === 'Identifier') return property.key.name
  if (
    property.key.type === 'Literal' &&
    typeof property.key.value === 'string'
  )
    return property.key.value
  return null
}

// The expression under any cast, satisfies, non-null assertion or optional
// chain.
const unwrap = ({ node }) =>
  node && TYPE_WRAPPERS.has(node.type)
    ? unwrap({ node: node.expression })
    : node

// The object literals an expression can evaluate to: itself, or each branch
// of a conditional or a logical expression.
const objectsOf = ({ node }) => {
  const value = unwrap({ node })
  if (value?.type === 'ObjectExpression') return [value]
  if (value?.type === 'ConditionalExpression')
    return [
      ...objectsOf({ node: value.consequent }),
      ...objectsOf({ node: value.alternate })
    ]
  if (value?.type === 'LogicalExpression')
    return [
      ...objectsOf({ node: value.left }),
      ...objectsOf({ node: value.right })
    ]
  return []
}

const isTrackName = ({ node }) =>
  (node.type === 'Identifier' && node.name === TRACK_METHOD) ||
  (node.type === 'Literal' && node.value === TRACK_METHOD)

// `track(`, `x.track(`, `x?.track(` and `x['track'](`.
const isTrackCall = ({ node }) => {
  const callee = unwrap({ node: node.callee })
  if (callee.type === 'Identifier') return callee.name === TRACK_METHOD
  if (callee.type !== 'MemberExpression') return false
  return callee.computed
    ? callee.property.type === 'Literal' &&
        isTrackName({ node: callee.property })
    : isTrackName({ node: callee.property })
}

// The literal keys of the properties objects of a track call, each with the
// node to report on, through any cast and either branch of a conditional.
// Any other call, or a properties value that is no object literal, yields
// none.
export const trackPropertyKeys = ({ node }) => {
  if (!isTrackCall({ node })) return []
  return objectsOf({ node: node.arguments[0] }).flatMap((params) => {
    const properties = params.properties.find(
      (entry) => keyNameOf({ property: entry }) === PROPERTIES_KEY
    )
    return objectsOf({ node: properties?.value }).flatMap((object) =>
      object.properties.flatMap((entry) => {
        const key = keyNameOf({ property: entry })
        return key === null ? [] : [{ key, node: entry.key }]
      })
    )
  })
}
