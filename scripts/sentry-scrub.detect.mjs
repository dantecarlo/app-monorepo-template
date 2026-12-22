// ---------------------------------------------------------------------------
// Classifier for check 42 of verify-security-static. Not a gate on its own:
// it exports a pure function over a path and the `readText` the caller gives
// it, and verify-security-static.mjs reports its result.
//
// A Sentry client is found by its code: a call of the SDK's `init`. It keeps
// personal data out of what it sends when each hook returns only what
// `scrubPII` of the core returns, or nothing. The check reads the code of each
// `init` on its own, so a scrub in a comment, in another object, or called
// with its result dropped counts for nothing. It fails closed: a hook it
// cannot follow is a finding.
// ---------------------------------------------------------------------------

import ts from 'typescript'

import {
  effectiveValue,
  everyNode,
  importsOf,
  isFunction,
  parseSource,
  returnsOf,
  valueOf
} from './app-source.mjs'
import {
  INIT_NAME,
  NAMESPACE_IMPORT,
  SCRUB_MODULE,
  SCRUB_NAME,
  SCRUBBED_HOOKS,
  SENTRY_GAP,
  SENTRY_SCOPE
} from './sentry-scrub.constant.mjs'

// What the file calls to start Sentry: `Sentry.init` for a namespace import,
// and the local name of an `init` it imports by name.
const initNamesOf = ({ file }) =>
  importsOf({ file })
    .filter(({ specifier }) => specifier.startsWith(SENTRY_SCOPE))
    .flatMap(({ exported, local }) => {
      if (exported === NAMESPACE_IMPORT) return [`${local}.${INIT_NAME}`]
      return exported === INIT_NAME ? [local] : []
    })

const initCallsOf = ({ file }) => {
  const names = initNamesOf({ file })
  return everyNode({ node: file }).filter(
    (node) =>
      ts.isCallExpression(node) && names.includes(node.expression.getText())
  )
}

const isScrubCall = ({ file, node }) =>
  ts.isCallExpression(node) &&
  importsOf({ file }).some(
    ({ exported, local, specifier }) =>
      exported === SCRUB_NAME &&
      specifier === SCRUB_MODULE &&
      local === node.expression.getText()
  )

const isNothing = ({ node }) => node.kind === ts.SyntaxKind.NullKeyword

const scrubs = ({ hook }) => {
  if (hook === null || !isFunction(hook)) return false
  const returned = returnsOf(hook)
  return (
    returned.length > 0 &&
    returned.every(
      (node) =>
        node !== undefined &&
        (isNothing({ node }) || isScrubCall({ file: hook.file, node }))
    )
  )
}

// What each Sentry client the file at `path` starts lacks to scrub what it
// sends, or null when the file starts none. A file that never spells the SDK's
// scope imports none of it, and is not parsed.
export const findScrubGaps = ({ appDir, path, readText }) => {
  const source = readText({ path }) ?? ''
  if (!source.includes(SENTRY_SCOPE)) return null
  const file = parseSource({ path, source })
  const calls = initCallsOf({ file })
  if (calls.length === 0) return null
  const follow = ({ node, within = file }) =>
    valueOf({ appDir, file: within, node, readText })
  return calls.flatMap(({ arguments: [argument] }) => {
    const options = argument === undefined ? null : follow({ node: argument })
    if (options === null || !ts.isObjectLiteralExpression(options.node)) {
      return [SENTRY_GAP.UNREADABLE_OPTIONS]
    }
    return SCRUBBED_HOOKS.filter((key) => {
      const node = effectiveValue({ key, object: options.node })
      const hook =
        node === null ? null : follow({ node, within: options.file })
      return !scrubs({ hook })
    }).map(
      (key) =>
        `Sentry.init does not scrub in ${key}: every return is ` +
        `${SCRUB_NAME}(…) of ${SCRUB_MODULE}, or null`
    )
  })
}
