#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-maps — architecture-map integrity.
//
// Two independent checks, both must pass for a green run:
//
//   (A) Map-path integrity. Every repo-relative path referenced inside
//       docs/maps/global-map.md (a `backtick path` that looks like a real
//       location, or a markdown link target) MUST resolve to a file or
//       directory that exists. This keeps the navigable index honest — a
//       moved/renamed thing fails the gate until the map is updated.
//
//   (D) Reverse map coverage. For each app, lists PascalCase child
//       directories under src/services/<Domain> and
//       src/screens/<Screen>. Each on-disk domain/screen MUST be referenced
//       by at least one path substring in docs/maps/global-map.md. Catches
//       real domains/screens that were added to the codebase but never
//       documented in the map (the inverse of check A).
//
// The apps are the ones the ESLint config reads: every folder under apps/
// that holds a package.json (scripts/eslint-config.detect.mjs).
//
// The literal audits this gate once held, (B) of numbers and (C) of colours,
// are the literal family's (harness/literals LIT-20): local/no-magic-value
// and local/style-token-values judge the same src/ globs, by the classifier
// the rules share.
//
// Usage:
//   node scripts/verify-maps.mjs                 # the repository
//   node scripts/verify-maps.mjs --root <dir>    # another tree
// ---------------------------------------------------------------------------

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

import { listApps } from './eslint-config.detect.mjs'
import {
  GLOBAL_MAP,
  IGNORED_DIRS,
  LINK_TARGET,
  PATH_ROOTS,
  PATH_TOKEN,
  REPO_ROOT
} from './verify-maps.constant.mjs'

const { values } = parseArgs({
  options: { root: { default: REPO_ROOT, type: 'string' } }
})
const scanRoot = resolve(values.root)

// The apps of the workspace.
const appRoots = listApps({ root: scanRoot })

const exists = ({ repoRelPath }) => {
  try {
    statSync(resolve(scanRoot, repoRelPath))
    return true
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Check (A) — map-path integrity.
// ---------------------------------------------------------------------------

const looksLikePath = ({ token }) => {
  if (token.includes('*')) return false // glob / alias root, not a real path
  if (token.includes('<') || token.includes('>')) return false // placeholder
  if (token.startsWith('@')) return false // alias import, not a filesystem path
  if (token.startsWith('http')) return false
  if (token.includes(' ')) return false // prose, not a path
  return PATH_ROOTS.some((root) => token.startsWith(root))
}

const verifyMapPaths = () => {
  if (!exists({ repoRelPath: GLOBAL_MAP })) {
    return { missing: [], ok: false, reason: `${GLOBAL_MAP} not found` }
  }

  const content = readFileSync(resolve(scanRoot, GLOBAL_MAP), 'utf8')
  const tokens = [...content.matchAll(PATH_TOKEN)]
    .map(([, token]) => token.trim())
    .filter((token) => looksLikePath({ token }))
  const links = [...content.matchAll(LINK_TARGET)]
    .map(([, link]) => link.trim())
    .filter((link) => !link.startsWith('#') && !link.startsWith('http'))
    .map((link) => link.split('#')[0]) // drop in-page anchor
    .filter((target) => target !== '')
    // Map links are relative to docs/maps/ — resolve against that dir.
    .map((target) => join('docs/maps', target))
  const referenced = [...new Set([...tokens, ...links])]
  const missing = referenced.filter(
    // tolerate trailing slash on dirs
    (ref) => !exists({ repoRelPath: ref.replace(/\/$/, '') })
  )

  return {
    missing,
    ok: missing.length === 0,
    referenced: referenced.length
  }
}

// ---------------------------------------------------------------------------
// Check (D) — reverse map coverage.
// ---------------------------------------------------------------------------

// PascalCase folder detection — service domains and screens always use PascalCase.
const isPascalCase = ({ name }) => /^[A-Z][A-Za-z0-9]*$/.test(name)

const listPascalDirs = ({ parentPath }) => {
  try {
    return readdirSync(parentPath).filter((entry) => {
      if (IGNORED_DIRS.has(entry)) return false
      if (!isPascalCase({ name: entry })) return false
      try {
        return statSync(join(parentPath, entry)).isDirectory()
      } catch {
        return false
      }
    })
  } catch {
    return []
  }
}

// A domain or screen is covered when at least one map reference starts with
// (or contains) its full repo-relative folder path.
const verifyReverseMapCoverage = ({ mapContent }) => {
  const uncovered = appRoots
    .flatMap((appRoot) =>
      ['services', 'screens'].map((subdir) => `${appRoot}/src/${subdir}`)
    )
    .flatMap((parent) =>
      listPascalDirs({ parentPath: resolve(scanRoot, parent) }).map(
        (domain) => `${parent}/${domain}`
      )
    )
    .filter((stem) => !mapContent.includes(stem))

  return { ok: uncovered.length === 0, uncovered }
}

// ---------------------------------------------------------------------------
// Run.
// ---------------------------------------------------------------------------

const map = verifyMapPaths()

// Load map content once for check (D).
const mapContent = (() => {
  try {
    return readFileSync(resolve(scanRoot, GLOBAL_MAP), 'utf8')
  } catch {
    return ''
  }
})()
const reverse = verifyReverseMapCoverage({ mapContent })

const failed = !map.ok || !reverse.ok

console.log('verify-maps: report\n')

// (A) map integrity — FATAL.
if (!map.ok) {
  if (map.reason) {
    console.error(`  [A] map integrity: FAIL — ${map.reason}`)
  } else {
    console.error(
      `  [A] map integrity: FAIL — ${map.missing.length} dead reference(s) in ${GLOBAL_MAP}:`
    )
    map.missing.forEach((ref) => console.error(`        - \`${ref}\``))
  }
} else {
  console.log(
    `  [A] map integrity: OK — ${map.referenced} reference(s) in ${GLOBAL_MAP} all resolve.`
  )
}

// (D) reverse map coverage — FATAL.
if (!reverse.ok) {
  console.error(
    `\n  [D] reverse coverage: FAIL — ${reverse.uncovered.length} domain/screen(s) on disk not referenced in ${GLOBAL_MAP}:`
  )
  reverse.uncovered.forEach((stem) =>
    console.error(
      `        - "${stem}" exists on disk but is not referenced in docs/maps/global-map.md`
    )
  )
  console.error(
    '\n      Add a row for each missing domain/screen to docs/maps/global-map.md.'
  )
} else {
  console.log(
    `  [D] reverse coverage: OK — all on-disk domains/screens are referenced in ${GLOBAL_MAP}.`
  )
}

console.log('')

if (failed) {
  console.error('verify-maps: FAILED.\n')
  process.exit(1)
}

console.log('verify-maps: OK.\n')
