#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-maps — architecture-map integrity + inline-literal audit.
//
// Four independent checks, all must pass for a green run:
//
//   (A) Map-path integrity. Every repo-relative path referenced inside
//       docs/maps/global-map.md (a `backtick path` that looks like a real
//       location, or a markdown link target) MUST resolve to a file or
//       directory that exists. This keeps the navigable index honest — a
//       moved/renamed thing fails the gate until the map is updated.
//
//   (B) Inline-literal audit. Walks source units with the TypeScript AST and
//       flags magic NUMERIC literals that live OUTSIDE the two files where
//       literals are the point (`*.constant.ts`, `*.style.ts`). It mirrors
//       the ESLint `no-magic-numbers` contract exactly — allowlist [-1,0,1,2],
//       `detectObjects:false` (object-property values are design, allowed),
//       `enforceConst` (named const initializers are the CORRECT pattern,
//       allowed), `ignoreArrayIndexes`, `ignoreEnums` — so it never disagrees
//       with the linter. Its added value is COVERAGE: ESLint runs per
//       workspace; this single pass scans the whole tree at once and reports
//       any stray magic number as a fatal offender, complementing the rule.
//
//   (C) Inline color-literal audit. Same AST walk as (B); flags string
//       literals whose full text matches a hex color (#RGB / #RRGGBB) or a
//       color-function call (rgb(), rgba(), hsl(), hsla()).
//       Exemptions: same file-suffix scope as (B) — *.constant.ts and
//       *.style.ts are allowed (literals are the point there), as is the
//       entire packages/tokens/src/** tree (design source of truth).
//       Fix: move color values into packages/tokens, a *.constant.ts, or a
//       *.style.ts.
//
//   (D) Reverse map coverage. For each app, lists PascalCase child
//       directories under src/services/<Domain> and
//       src/screens/<Screen>. Each on-disk domain/screen MUST be referenced
//       by at least one path substring in docs/maps/global-map.md. Catches
//       real domains/screens that were added to the codebase but never
//       documented in the map (the inverse of check A).
//
// The apps are the ones the ESLint config reads: every folder under apps/
// that holds a package.json (scripts/eslint-config.detect.mjs). Check (B)
// and (C) scan the src/ of each, and every package.
//
// Why the TS AST and not a regex: a line scanner cannot tell `borderRadius: 8`
// (object value, allowed) from `setTimeout(fn, 800)` (standalone, magic), nor
// strip numbers inside strings (`'OpenAPI 3.1'`) or className utilities
// (`px-2`). The AST gives the same precision ESLint has, with no extra deps
// (typescript is already a devDependency).
//
// Usage:
//   node scripts/verify-maps.mjs                 # full repo
//   node scripts/verify-maps.mjs apps/<app>/src  # restrict the literal scan
//   node scripts/verify-maps.mjs --root <dir>    # another tree
// ---------------------------------------------------------------------------

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

import ts from 'typescript'

import { listApps } from './eslint-config.detect.mjs'
import {
  GLOBAL_MAP,
  HEX_COLOR_RE,
  HEX_EXEMPT_PATH_SEGMENTS,
  IGNORED_DIRS,
  LINK_TARGET,
  LITERAL_EXEMPT_SUFFIXES,
  NUMBER_ALLOWLIST,
  PATH_ROOTS,
  PATH_TOKEN,
  REPO_ROOT,
  SCANNED_SUFFIXES,
  TEST_INFRA_SEGMENTS
} from './verify-maps.constant.mjs'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { root: { default: REPO_ROOT, type: 'string' } }
})
const scanRoot = resolve(values.root)

const isHexExemptPath = ({ absPath }) => {
  const normalized = absPath.replaceAll('\\', '/')
  return HEX_EXEMPT_PATH_SEGMENTS.some((seg) => normalized.includes(seg))
}

// The apps of the workspace.
const appRoots = listApps({ root: scanRoot })

const toRepoRel = ({ absPath }) => absPath.replace(`${scanRoot}/`, '')

const isTestFile = ({ name }) => /\.test\.[cm]?[jt]sx?$/.test(name)

const isTestInfra = ({ path }) => {
  const normalized = path.replaceAll('\\', '/')
  return TEST_INFRA_SEGMENTS.some((seg) => normalized.includes(seg))
}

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
// Check (B) — inline-literal audit (TS AST, ESLint-faithful).
// ---------------------------------------------------------------------------

const scannedSuffixFor = ({ name }) =>
  SCANNED_SUFFIXES.find((suffix) => name.endsWith(suffix)) ?? null

const isLiteralExempt = ({ name }) =>
  LITERAL_EXEMPT_SUFFIXES.some((suffix) => name.endsWith(suffix))

const isAudited = ({ name, path }) =>
  !isTestFile({ name }) &&
  !isTestInfra({ path }) &&
  !isLiteralExempt({ name }) &&
  scannedSuffixFor({ name }) !== null

// Every file under `dir` the audit reads, at any depth.
const collectFiles = ({ dir }) =>
  readdirSync(dir)
    .filter((name) => !IGNORED_DIRS.has(name))
    .flatMap((name) => {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) return collectFiles({ dir: path })
      return isAudited({ name, path }) ? [path] : []
    })

// A numeric literal is ALLOWED (skipped) when, per the ESLint contract, it is:
//   - in the allowlist [-1, 0, 1, 2]
//   - the initializer of a `const` declaration (enforceConst)
//   - an object-literal property VALUE (detectObjects:false)
//   - an array index (ignoreArrayIndexes)
//   - a member of an enum (ignoreEnums)
//   - a TS literal type / type index (ignoreTypeIndexes)
// Anything else is a magic-number offender.
const isAllowedNumeric = ({ node, value }) => {
  if (NUMBER_ALLOWLIST.has(value)) return true

  // Unwrap a unary minus so `-5` is judged by its real parent context.
  const current =
    node.parent &&
    ts.isPrefixUnaryExpression(node.parent) &&
    node.parent.operator === ts.SyntaxKind.MinusToken
      ? node.parent
      : node
  const { parent } = current

  if (!parent) return false

  // enforceConst: `const X = 5` is the CORRECT extraction pattern.
  if (
    ts.isVariableDeclaration(parent) &&
    parent.initializer === current &&
    parent.parent &&
    ts.isVariableDeclarationList(parent.parent) &&
    (parent.parent.flags & ts.NodeFlags.Const) !== 0
  ) {
    return true
  }

  // detectObjects:false — object-literal property values are design, allowed.
  if (ts.isPropertyAssignment(parent) && parent.initializer === current) {
    return true
  }

  // ignoreArrayIndexes — `arr[3]`.
  if (
    ts.isElementAccessExpression(parent) &&
    parent.argumentExpression === current
  ) {
    return true
  }

  // ignoreEnums — `enum E { A = 5 }`.
  if (ts.isEnumMember(parent) && parent.initializer === current)
    return true

  // ignoreTypeIndexes / literal types — `type T = Foo[5]`, `type U = 5`.
  if (ts.isLiteralTypeNode(parent) || ts.isIndexedAccessTypeNode(parent)) {
    return true
  }

  // JSX attribute values — `<View intensity={40} />`. ESLint's
  // `no-magic-numbers` ignores JSX attribute literals (verified against the
  // linter), so this pass must too. Walk up through the wrapping
  // JsxExpression to its JsxAttribute parent.
  if (ts.isJsxExpression(parent) && parent.parent) {
    if (ts.isJsxAttribute(parent.parent)) return true
  }

  return false
}

const auditFile = ({ file, hexOffenders, numericOffenders }) => {
  const source = readFileSync(file, 'utf8')
  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    /* setParentNodes */ true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  )

  const checkHex = !isHexExemptPath({ absPath: file })

  const visit = ({ node }) => {
    if (ts.isNumericLiteral(node)) {
      const value = Number(node.text)
      if (!isAllowedNumeric({ node, value })) {
        const { line } = sourceFile.getLineAndCharacterOfPosition(
          node.getStart(sourceFile)
        )
        numericOffenders.push({
          line: line + 1,
          path: toRepoRel({ absPath: file }),
          value: node.text
        })
      }
    }

    // Check (C) — hex-color string literals.
    if (checkHex) {
      if (
        ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node)
      ) {
        if (HEX_COLOR_RE.test(node.text)) {
          const { line } = sourceFile.getLineAndCharacterOfPosition(
            node.getStart(sourceFile)
          )
          hexOffenders.push({
            line: line + 1,
            path: toRepoRel({ absPath: file }),
            value: node.text
          })
        }
      }
    }

    ts.forEachChild(node, (child) => visit({ node: child }))
  }

  visit({ node: sourceFile })
}

const auditLiterals = ({ roots }) => {
  const files = roots.flatMap((root) => {
    const dir = resolve(scanRoot, root)
    try {
      return statSync(dir).isDirectory() ? collectFiles({ dir }) : []
    } catch {
      // root does not exist — skip silently (template apps may vary)
      return []
    }
  })

  const hexOffenders = []
  const numericOffenders = []
  files.forEach((file) =>
    auditFile({ file, hexOffenders, numericOffenders })
  )

  return { hexOffenders, numericOffenders, scanned: files.length }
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

// The sources the literal audit scans by default: every app's src/ and every
// package.
const scanRoots = positionals.length
  ? positionals
  : [...appRoots.map((app) => `${app}/src`), 'packages']

const map = verifyMapPaths()
const literals = auditLiterals({ roots: scanRoots })

// Load map content once for check (D).
const mapContent = (() => {
  try {
    return readFileSync(resolve(scanRoot, GLOBAL_MAP), 'utf8')
  } catch {
    return ''
  }
})()
const reverse = verifyReverseMapCoverage({ mapContent })

const failed =
  !map.ok ||
  literals.numericOffenders.length > 0 ||
  literals.hexOffenders.length > 0 ||
  !reverse.ok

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

// (B) inline literals — magic numbers are FATAL (mirror the ESLint contract).
if (literals.numericOffenders.length > 0) {
  console.error(
    `\n  [B] inline literals: FAIL — ${literals.numericOffenders.length} magic number(s) outside *.constant.ts / *.style.ts:`
  )
  literals.numericOffenders.forEach(({ line, path, value }) =>
    console.error(`        - ${path}:${line} -> ${value}`)
  )
  console.error(
    '\n      Move standalone magic numbers into a *.constant.ts value or an enum.'
  )
} else {
  console.log(
    `  [B] inline literals: OK — ${literals.scanned} unit(s) scanned, no stray magic numbers.`
  )
}

// (C) color literals (hex + color functions) — FATAL.
if (literals.hexOffenders.length > 0) {
  console.error(
    `\n  [C] color literals: FAIL — ${literals.hexOffenders.length} inline color literal(s) (hex or rgba/rgb/hsl/hsla) outside *.constant.ts / *.style.ts / packages/tokens/src:**`
  )
  literals.hexOffenders.forEach(({ line, path, value }) =>
    console.error(`        - ${path}:${line} -> "${value}"`)
  )
  console.error(
    '\n      Move color values into packages/tokens, a *.constant.ts, or a *.style.ts.'
  )
} else {
  console.log(
    `  [C] color literals: OK — ${literals.scanned} unit(s) scanned, no inline hex or color-function literals.`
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
