// ---------------------------------------------------------------------------
// Classifier for check 41 of verify-security-static. Not a gate on its own:
// it exports a pure function over a path and the `readText` the caller gives
// it, and verify-security-static.mjs reports its result.
//
// A header protects the app when a rule that matches every path sets it to a
// value that reaches its minimum, and no other rule sets it below. The check
// reads the code of the next config, so a name in a comment, a longer name
// that holds it, an empty value and a list no config uses count for nothing.
// It fails closed: headers it cannot follow are missing headers.
// ---------------------------------------------------------------------------

import ts from 'typescript'

import {
  effectiveValue,
  everyNode,
  isFunction,
  parseSource,
  returnsOf,
  valueOf
} from './app-source.mjs'
import {
  CONDITION_KEYS,
  EVERY_PATH_SOURCES,
  HEADER_NAME_KEY,
  HEADER_VALUE_KEY,
  HEADERS_GAP,
  HEADERS_KEY,
  MAX_AGE,
  REQUIRED_SECURITY_HEADERS,
  SOURCE_KEY
} from './security-headers.constant.mjs'

// Readers of one app: each takes `{ file, node }`, a value and the file it is
// written in, and answers null for a shape it cannot follow.
const readersOf = ({ appDir, readText }) => {
  const follow = ({ file, node }) => valueOf({ appDir, file, node, readText })

  const memberOf = ({ key, value }) => {
    const node = effectiveValue({ key, object: value.node })
    return node === null ? null : follow({ file: value.file, node })
  }

  const textOf = ({ value }) =>
    value !== null && ts.isStringLiteralLike(value.node)
      ? value.node.text
      : null

  // The objects of a list, those of a list spread into it included; what it
  // cannot follow is left out, and so counts for nothing.
  const objectsOf = ({ value }) => {
    if (value === null || !ts.isArrayLiteralExpression(value.node)) return []
    return value.node.elements.flatMap((element) => {
      if (ts.isSpreadElement(element)) {
        return objectsOf({
          value: follow({ file: value.file, node: element.expression })
        })
      }
      const item = follow({ file: value.file, node: element })
      return item !== null && ts.isObjectLiteralExpression(item.node)
        ? [item]
        : []
    })
  }

  return { follow, memberOf, objectsOf, textOf }
}

// The `headers` functions of the config objects of the file. A rule has a
// `headers` key too, and its value is a list.
const headersFunctionsOf = ({ file, follow }) =>
  everyNode({ node: file })
    .filter(ts.isObjectLiteralExpression)
    .map((object) => effectiveValue({ key: HEADERS_KEY, object }))
    .filter((node) => node !== null)
    .map((node) => follow({ file, node }))
    .filter((value) => value !== null && isFunction(value))

const rulesOf = ({ file, readers }) => {
  const { follow, memberOf, objectsOf, textOf } = readers
  const functions = headersFunctionsOf({ file, follow })
  const [build] = functions
  const returned = functions.length === 1 ? returnsOf(build) : []
  if (returned.length !== 1 || returned[0] === undefined) return null
  const list = follow({ file: build.file, node: returned[0] })
  return objectsOf({ value: list }).map((rule) => ({
    headers: objectsOf({ value: memberOf({ key: HEADERS_KEY, value: rule }) }).map(
      (value) => ({
        name: textOf({ value: memberOf({ key: HEADER_NAME_KEY, value }) }),
        value: textOf({ value: memberOf({ key: HEADER_VALUE_KEY, value }) })
      })
    ),
    isConditional: rule.node.properties.some(({ name }) =>
      CONDITION_KEYS.includes(name?.text)
    ),
    source: textOf({ value: memberOf({ key: SOURCE_KEY, value: rule }) })
  }))
}

const reachesMinimum = ({ requirement, value }) => {
  if (value === null) return false
  const { accepts, maxAgeAtLeast } = requirement
  return maxAgeAtLeast === undefined
    ? accepts.test(value)
    : Number(MAX_AGE.exec(value)?.groups.seconds ?? 0) >= maxAgeAtLeast
}

const gapsOf = ({ requirement, rules }) => {
  const set = rules.flatMap(({ headers, isConditional, source }) =>
    headers
      .filter(({ name }) => name?.toLowerCase() === requirement.name.toLowerCase())
      .map(({ value }) => ({
        isEverywhere: !isConditional && EVERY_PATH_SOURCES.includes(source),
        source,
        value
      }))
  )
  return [
    ...(set.some(({ isEverywhere }) => isEverywhere)
      ? []
      : [`Required security header missing on every path: ${requirement.name}`]),
    ...set
      .filter(({ value }) => !reachesMinimum({ requirement, value }))
      .map(
        ({ source }) =>
          `Security header below its minimum on ${source ?? 'a path not read here'}: ` +
          `${requirement.name} takes ${requirement.minimum}`
      )
  ]
}

// What the next config at `path`, of the app at `appDir`, lacks to protect
// every response; none when it protects them.
export const findHeaderGaps = ({ appDir, path, readText }) => {
  const source = readText({ path })
  if (source === null) return [HEADERS_GAP.UNREADABLE]
  const rules = rulesOf({
    file: parseSource({ path, source }),
    readers: readersOf({ appDir, readText })
  })
  return rules === null
    ? [HEADERS_GAP.NO_RULES]
    : REQUIRED_SECURITY_HEADERS.flatMap((requirement) =>
        gapsOf({ requirement, rules })
      )
}
