#!/usr/bin/env node
// ---------------------------------------------------------------------------
// report-doc-drift — the docs whose governed code changed after they were
// last verified (DOCDRIFT-02 to DOCDRIFT-04).
//
// Each doc under docs/ (outside docs/audits/, docs/decisions/ and the screen
// map template, doc-drift.detect.mjs) names the paths it governs and the
// commit it was verified at, as a living spec does. A file under those paths
// that differs from that commit, committed or not, makes the doc behind: its
// words may no longer say what the code does. The report prints one WARN
// line per doc behind or unmeasurable, and exits 1 when it prints any, so
// `pnpm validate` fails until each is re-verified: reading the code the doc
// governs, correcting what disagrees and moving its Verified line to the
// current commit.
//
// A project made from the template is measured from its birth, and a doc it
// synced from its own commit, exactly as report-spec-drift measures a spec
// (its measurement is the one used here).
//
// `--touched-by <ref>` narrows the report to the docs behind that have a
// changed file, since their verified commit, among the files the diff from
// `<ref>` to the working tree touches, and to nothing else: the ticket flow
// asks it of a ticket's branch (`dev-ticket` Step 7, `qa-ticket` Step 5).
//
// It does not judge whether a doc is wrong; a doc behind may still be true.
//
// Usage:
//   node scripts/report-doc-drift.mjs [--root <directory>] [--touched-by <ref>]
// ---------------------------------------------------------------------------

import { readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  collectDocDrift,
  DRIFT_KIND,
  inDocScope
} from './doc-drift.detect.mjs'
import {
  BIRTH,
  birthLine,
  birthOf,
  git,
  lines,
  measureFiles
} from './report-spec-drift.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const DOCS_FOLDER = 'docs'
const SAMPLE_SIZE = 5
const ROOT_FLAG = '--root'
const TOUCHED_FLAG = '--touched-by'

const toPosix = ({ path }) => path.split(sep).join('/')

const walkDocs = ({ directory }) => {
  const entries = (() => {
    try {
      return readdirSync(directory)
    } catch {
      return []
    }
  })()
  return entries.flatMap((entry) => {
    const path = join(directory, entry)
    return statSync(path).isDirectory()
      ? walkDocs({ directory: path })
      : [path]
  })
}

// Measures every doc of the scope under `root` against git, as
// report-spec-drift measures a spec.
export const measureDocDrift = ({ root }) =>
  measureFiles({
    files: walkDocs({ directory: join(root, DOCS_FOLDER) })
      .map((absolute) => toPosix({ path: relative(root, absolute) }))
      .filter((path) => inDocScope({ path }))
      .sort(),
    root
  })

// The files the diff from `ref` to the working tree touches: from the
// commit where the branch left `ref` when git finds one, untracked files
// included. Returns null when `ref` is not a revision of this repository.
export const touchedFiles = ({ ref, root }) => {
  const known = git({
    args: ['rev-parse', '--verify', `${ref}^{commit}`],
    root
  })
  if (!known.ok) return null
  const mergeBase = git({ args: ['merge-base', ref, 'HEAD'], root })
  const from = mergeBase.ok ? mergeBase.stdout.trim() : ref
  return new Set([
    ...lines({
      text: git({ args: ['diff', '--name-only', from], root }).stdout
    }),
    ...lines({
      text: git({
        args: ['ls-files', '--others', '--exclude-standard'],
        root
      }).stdout
    })
  ])
}

// The stale findings of docs whose changed files meet `touched`.
export const selectTouched = ({ findings, touched }) =>
  findings.filter(
    ({ changed, kind }) =>
      kind === DRIFT_KIND.stale &&
      changed.some((file) => touched.has(file))
  )

const readFlag = ({ flag }) => {
  const index = process.argv.indexOf(flag)
  return index === -1 ? undefined : process.argv[index + 1]
}

const SYNC_HINT =
  'read the code it governs, correct what disagrees, and move its ' +
  '"Verified against the code" line to the current commit'

const main = () => {
  const root = resolve(
    readFlag({ flag: ROOT_FLAG }) ?? resolve(HERE, '..')
  )
  const ref = readFlag({ flag: TOUCHED_FLAG })
  const birth = birthOf({ root })
  const measured = measureDocDrift({ root })
  const all = collectDocDrift({ measured })
  const touched =
    ref === undefined ? undefined : touchedFiles({ ref, root })
  if (touched === null) {
    console.log(
      `  WARN ${TOUCHED_FLAG}: ${ref} is not a revision of this repository`
    )
    process.exitCode = 1
    return
  }
  const findings =
    touched === undefined ? all : selectTouched({ findings: all, touched })
  const stale = findings.filter(({ kind }) => kind === DRIFT_KIND.stale)
  findings.forEach(({ changed, detail, kind }) => {
    const sample =
      kind === DRIFT_KIND.stale
        ? `, e.g. ${changed.slice(0, SAMPLE_SIZE).join(', ')} — ${SYNC_HINT}`
        : ''
    console.log(`  WARN ${detail}${sample}`)
  })
  console.log(
    `report-doc-drift: ${stale.length} of ${measured.length} doc(s) behind ` +
      `their code${ref === undefined ? '' : `, among those the diff from ${ref} touches`}, ` +
      `${findings.length - stale.length} unmeasurable finding(s). Not ` +
      'covered: whether a doc says what the code does, which only an agent ' +
      're-reading it judges; a doc behind may still be true.'
  )
  const said = ref === undefined ? birthLine({ birth }) : undefined
  if (said !== undefined) console.log(`  ${said}.`)
  if (
    findings.length > 0 ||
    (ref === undefined && birth.kind === BIRTH.lost)
  ) {
    process.exitCode = 1
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(HERE, 'report-doc-drift.mjs')
) {
  main()
}
