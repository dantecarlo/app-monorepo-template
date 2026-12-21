// ---------------------------------------------------------------------------
// How a gate reads the source of an app: the syntax tree of a file, every
// node of it, and the file of the app an import names. The detectors of
// verify-security-static share it. `readText` answers null for a path it
// cannot read, so a caller may read the disk or a planted tree.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'

import ts from 'typescript'

import {
  ALIAS_PREFIX,
  MODULE_SUFFIXES,
  SOURCE_DIR
} from './app-source.constant.mjs'

// The JSDoc tree is not built: no reader here uses it, and TypeScript 6.0.3
// never returns from a JSDoc that ends in `@tag-` and its closing mark.
export const parseSource = ({ path, source }) =>
  ts.createSourceFile(
    path,
    source,
    {
      jsDocParsingMode: ts.JSDocParsingMode.ParseNone,
      languageVersion: ts.ScriptTarget.Latest
    },
    true
  )

export const everyNode = ({ node }) => {
  const children = []
  ts.forEachChild(node, (child) => {
    children.push(child)
  })
  return [node, ...children.flatMap((child) => everyNode({ node: child }))]
}

// The file of the app at `appDir` that `specifier` names when `from` imports
// it, through the `@/` alias or a relative path; null for a package or a
// module that is not there.
export const resolveInApp = ({ appDir, from, readText, specifier }) => {
  const bases = [
    specifier.startsWith(ALIAS_PREFIX)
      ? posix.join(appDir, SOURCE_DIR, specifier.slice(ALIAS_PREFIX.length))
      : null,
    specifier.startsWith('.')
      ? posix.join(posix.dirname(from), specifier)
      : null
  ]
  const base = bases.find((candidate) => candidate !== null) ?? null
  if (base === null) return null
  return (
    MODULE_SUFFIXES.map((suffix) => `${base}${suffix}`).find(
      (candidate) => readText({ path: candidate }) !== null
    ) ?? null
  )
}
