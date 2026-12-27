#!/usr/bin/env node
// ---------------------------------------------------------------------------
// i18n-move-key — moves a catalog key, or a node with its leaves, in every
// catalog and at every reader, or changes nothing (harness/literals LIT-23).
//
// A reader is what verify:i18n-keys counts as a use: a string that names a
// path of the node whole, a template literal's leading text inside it, and a
// member chain read off an imported catalog; test files read keys too. Every
// file is planned in memory first, and the move is refused, with nothing
// written, when:
// - `from` is in no catalog, or missing from one of them;
// - `to` already exists in a catalog, as a key or a node, or a key of one is
//   its ancestor; or `to` sits inside `from`;
// - a moved leaf would hang from no owner the gate accepts, or break the
//   casing its place takes: one owner path per move, checked the way the gate
//   checks a key;
// - a template head reaches beyond the node, so a rewrite would break its
//   other keys; or a member chain would need a segment no identifier spells.
//
// Not covered: a key built by concatenation or held in a variable another
// module fills, which the gate cannot see either; files outside the `src/`
// of an app or a package.
//
// Usage:
//   pnpm i18n:move-key <from> <to> [--root <directory>]
// ---------------------------------------------------------------------------

import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process, { argv } from 'node:process'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

import { readArchitecture } from '../eslint-local-rules/architecture.detect.mjs'
import { readLiteralsContract } from '../eslint-local-rules/literals-contract.detect.mjs'
import {
  CARRIAGE_RETURN_LINE_FEED,
  CATALOG_INDENT,
  IDENTIFIER_SEGMENT,
  LINE_FEED,
  MIN_KEY_SEGMENTS,
  MOVE_ARGUMENTS,
  TOOL_ID,
  USAGE
} from './i18n-move-key.constant.mjs'
import { sourceFilesOf } from './report-literals.mjs'
import {
  leavesOf,
  placementProblemsOf,
  readBlocks,
  readCatalogFiles
} from './verify-i18n-keys.mjs'
import {
  CATALOG_IMPORT,
  KEY_SEPARATOR,
  KEY_TEMPLATE_HEAD,
  KEY_TEXT,
  MEMBER_CHAIN,
  REPO_ROOT,
  TEXT_ENCODING
} from './verify-i18n-keys.constant.mjs'

const codeOf = ({ text }) => `\`${text}\``

const isNode = ({ value }) => typeof value === 'object' && value !== null

// The value at a path of a catalog shape, or undefined.
const valueAt = ({ segments, shape }) =>
  segments.reduce(
    (node, segment) =>
      isNode({ value: node }) && Object.hasOwn(node, segment) ? node[segment] : undefined,
    shape
  )

// The shape without the node at `segments`, a parent it leaves empty dropped.
const withoutNode = ({ segments, shape }) => {
  const [head, ...rest] = segments
  return Object.fromEntries(
    Object.entries(shape).flatMap(([key, value]) => {
      if (key !== head) return [[key, value]]
      if (rest.length === 0) return []
      const child = withoutNode({ segments: rest, shape: value })
      return Object.keys(child).length > 0 ? [[key, child]] : []
    })
  )
}

// The shape with `value` at `segments`; each new key goes before the first
// key that sorts after it, so a sorted catalog stays sorted.
const withNode = ({ segments, shape, value }) => {
  const [head, ...rest] = segments
  const placed =
    rest.length === 0 ? value : withNode({ segments: rest, shape: shape[head] ?? {}, value })
  const entries = Object.entries(shape)
  if (Object.hasOwn(shape, head)) {
    return Object.fromEntries(entries.map(([key, old]) => [key, key === head ? placed : old]))
  }
  const after = entries.findIndex(([key]) => key > head)
  const at = after === -1 ? entries.length : after
  return Object.fromEntries([...entries.slice(0, at), [head, placed], ...entries.slice(at)])
}

const lineEndingOf = ({ text }) =>
  text.includes(CARRIAGE_RETURN_LINE_FEED) ? CARRIAGE_RETURN_LINE_FEED : LINE_FEED

const catalogTextOf = ({ shape, text }) => {
  const ending = lineEndingOf({ text })
  return `${JSON.stringify(shape, null, CATALOG_INDENT).replaceAll(LINE_FEED, ending)}${ending}`
}

const isWithin = ({ from, path }) => path === from || path.startsWith(`${from}${KEY_SEPARATOR}`)

const movedPath = ({ from, path, to }) => `${to}${path.slice(from.length)}`

// What stops the move in the catalogs: `from` absent from one, `to` taken.
const catalogProblemsOf = ({ catalogs, from, to }) => {
  const fromSegments = from.split(KEY_SEPARATOR)
  const toSegments = to.split(KEY_SEPARATOR)
  const missing = catalogs.filter(
    ({ shape }) => valueAt({ segments: fromSegments, shape }) === undefined
  )
  if (missing.length === catalogs.length) return [`${codeOf({ text: from })} is in no catalog`]
  return [
    ...missing.map(
      ({ path }) => `${codeOf({ text: from })} is missing from ${codeOf({ text: path })}`
    ),
    ...(isWithin({ from, path: to }) ? [`${codeOf({ text: to })} moves ${codeOf({ text: from })} inside itself`] : []),
    ...catalogs.flatMap(({ path, shape }) => {
      if (valueAt({ segments: toSegments, shape }) !== undefined) {
        return [`${codeOf({ text: to })} already exists in ${codeOf({ text: path })}`]
      }
      const above = toSegments
        .slice(0, -1)
        .map((_, index) => toSegments.slice(0, index + 1))
        .find((segments) => typeof valueAt({ segments, shape }) === 'string')
      return above
        ? [
            `${codeOf({ text: above.join(KEY_SEPARATOR) })} is a key of ${codeOf({ text: path })}, so ${codeOf({ text: to })} cannot hang below it`
          ]
        : []
    })
  ]
}

// The paths every catalog holds, nodes and leaves: what a string may name.
const pathsOf = ({ catalogs }) =>
  new Set(
    catalogs.flatMap(({ shape }) =>
      leavesOf({ shape }).flatMap((leaf) => {
        const segments = leaf.split(KEY_SEPARATOR)
        return segments.map((_, index) => segments.slice(0, index + 1).join(KEY_SEPARATOR))
      })
    )
  )

// A source text with every reader of `from` rewritten to `to`, and what stops
// the rewrite: `{ next, problems }`.
const rewriteReaders = ({ from, path, paths, text, to }) => {
  const problems = []
  const strings = text.replaceAll(KEY_TEXT, (match, named) =>
    named.split(KEY_SEPARATOR).length >= MIN_KEY_SEGMENTS &&
    isWithin({ from, path: named }) &&
    paths.has(named)
      ? match.replace(named, movedPath({ from, path: named, to }))
      : match
  )
  const heads = strings.replaceAll(KEY_TEMPLATE_HEAD, (match, head) => {
    if (head.startsWith(`${from}${KEY_SEPARATOR}`)) {
      return match.replace(head, movedPath({ from, path: head, to }))
    }
    if (`${from}${KEY_SEPARATOR}`.startsWith(head)) {
      problems.push(
        `${codeOf({ text: path })} reads ${codeOf({ text: head })} with a template, which reaches beyond ${codeOf({ text: from })}: move ${codeOf({ text: head.slice(0, -1) })} whole`
      )
    }
    return match
  })
  const chains = [...heads.matchAll(CATALOG_IMPORT)].reduce(
    (current, [, binding]) =>
      current.replaceAll(new RegExp(`\\b${binding}${MEMBER_CHAIN}`, 'gu'), (match, chain) => {
        if (isWithin({ from, path: chain })) {
          const moved = movedPath({ from, path: chain, to })
          if (moved.split(KEY_SEPARATOR).every((segment) => IDENTIFIER_SEGMENT.test(segment))) {
            return `${binding}${KEY_SEPARATOR}${moved}`
          }
          problems.push(
            `${codeOf({ text: path })} reads ${codeOf({ text: chain })} as a member chain, and ${codeOf({ text: moved })} is no member chain`
          )
        } else if (from.startsWith(`${chain}${KEY_SEPARATOR}`)) {
          problems.push(
            `${codeOf({ text: path })} reads ${codeOf({ text: chain })} as a member chain, which reaches beyond ${codeOf({ text: from })}: move ${codeOf({ text: chain })} whole`
          )
        }
        return match
      }),
    heads
  )
  return { next: chains, problems }
}

// Moves `from` to `to` under `root`: `{ changed, refused }`, the repository
// paths written, or the reasons nothing was.
export const moveKey = ({ from, root, to }) => {
  const { contract, findings } = readLiteralsContract({ root })
  if (contract === null) return { changed: [], refused: findings }
  const architecture = readArchitecture({ root })
  const blocks = readBlocks({ architecture, root })
  const catalogs = readCatalogFiles({ contract, root })
  const moved = catalogs.flatMap(({ shape }) => {
    const value = valueAt({ segments: from.split(KEY_SEPARATOR), shape })
    if (value === undefined) return []
    return isNode({ value }) ? leavesOf({ path: from.split(KEY_SEPARATOR), shape: value }) : [from]
  })
  const placement = [...new Set(moved)].flatMap((leaf) =>
    placementProblemsOf({ architecture, blocks, contract, key: movedPath({ from, path: leaf, to }) })
  )
  const paths = pathsOf({ catalogs })
  const readers = sourceFilesOf({ root, withTests: true }).map((path) => {
    const text = readFileSync(join(root, path), TEXT_ENCODING)
    return { path, text, ...rewriteReaders({ from, path, paths, text, to }) }
  })
  const refused = [
    ...catalogProblemsOf({ catalogs, from, to }),
    ...new Set(placement),
    ...readers.flatMap(({ problems }) => problems)
  ]
  if (refused.length > 0) return { changed: [], refused }
  const writes = [
    ...catalogs.map(({ path, shape, text }) => {
      const value = valueAt({ segments: from.split(KEY_SEPARATOR), shape })
      const next = withNode({
        segments: to.split(KEY_SEPARATOR),
        shape: withoutNode({ segments: from.split(KEY_SEPARATOR), shape }),
        value
      })
      return { next: catalogTextOf({ shape: next, text }), path, text }
    }),
    ...readers.map(({ next, path, text }) => ({ next, path, text }))
  ].filter(({ next, text }) => next !== text)
  writes.forEach(({ next, path }) => writeFileSync(join(root, path), next))
  return { changed: writes.map(({ path }) => path).sort(), refused: [] }
}

const main = () => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { root: { type: 'string' } }
  })
  if (positionals.length !== MOVE_ARGUMENTS) {
    console.error(USAGE)
    process.exitCode = 1
    return
  }
  const [from, to] = positionals
  const { changed, refused } = moveKey({
    from,
    root: values.root ? resolve(values.root) : REPO_ROOT,
    to
  })
  if (refused.length > 0) {
    console.error(`${TOOL_ID}: refused, nothing written:`)
    refused.forEach((reason) => console.error(`  ${reason}`))
    process.exitCode = 1
    return
  }
  console.log(`${TOOL_ID}: moved ${codeOf({ text: from })} to ${codeOf({ text: to })} in ${changed.length} file(s):`)
  changed.forEach((path) => console.log(`  ${path}`))
}

if (argv[1] && pathToFileURL(resolve(argv[1])).href === import.meta.url) main()
