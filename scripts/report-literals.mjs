#!/usr/bin/env node
// ---------------------------------------------------------------------------
// report-literals — the backlog of the literal family (harness/literals
// LIT-21): every literal its three rules refuse in the source of the apps and
// the packages, by kind, with the files it sits in and where it goes.
//
// It runs the family's own rules (local/no-magic-value, local/style-token-values
// and local/no-ui-literal) through ESLint's Linter on every file, so it counts
// exactly what they report and judges nothing itself; destinations come from
// the repository's contracts (eslint-local-rules/literal-destination.detect.mjs).
// It writes nothing and exits 0 whatever it finds: the rules are the gate.
//
// NOT covered: a literal a hand-over gives another rule (LIT-29) is not
// counted until the config declares hand-overs (tasks.md T20); tests and
// declaration files, which the family does not judge.
//
// Usage:
//   node scripts/report-literals.mjs [--root <directory>] [--json]
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { argv, stdout } from 'node:process'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

import { Linter } from 'eslint'
import tseslint from 'typescript-eslint'

import { isTestFile } from '../eslint-local-rules/constant-rules.detect.mjs'
import localRules from '../eslint-local-rules/index.mjs'
import { LITERAL_KIND } from '../eslint-local-rules/literal.constant.mjs'
import { destinationOf } from '../eslint-local-rules/literal-destination.detect.mjs'
import { readLiteralsContract } from '../eslint-local-rules/literals-contract.detect.mjs'
import {
  CONTRACT_MESSAGE_ID,
  DECLARATION_FILE,
  FAMILY_RULES,
  IGNORED_FOLDERS,
  OWNED_BY_THE_BLOCK,
  RAW_COLOR_MESSAGE_ID,
  REPO_ROOT,
  RULE,
  SCOPE_PARTS,
  SOURCE_FILE,
  SOURCE_FOLDER,
  TEXT_ENCODING,
  TOP_DESTINATIONS,
  TOP_REPEATS,
  UI_LITERAL_MESSAGE_ID,
  WORKSPACE_FOLDERS
} from './report-literals.constant.mjs'
import { constantFilesFor, layoutFor } from '../eslint-local-rules/literals-root.detect.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

const subfolders = ({ dir }) =>
  existsSync(dir)
    ? readdirSync(dir).filter((entry) => statSync(join(dir, entry)).isDirectory())
    : []

const filesBelow = ({ dir }) =>
  readdirSync(dir)
    .filter((entry) => !IGNORED_FOLDERS.has(entry))
    .flatMap((entry) => {
      const full = join(dir, entry)
      return statSync(full).isDirectory() ? filesBelow({ dir: full }) : [full]
    })

// Every source file the family judges under `root`, repository-relative.
// The source files of every app and package, test files left out unless
// `withTests` asks for them (a key move rewrites them too, LIT-23).
export const sourceFilesOf = ({ root, withTests = false }) =>
  WORKSPACE_FOLDERS.flatMap((top) =>
    subfolders({ dir: join(root, top) })
      .map((name) => join(root, top, name, SOURCE_FOLDER))
      .filter((dir) => existsSync(dir))
      .flatMap((dir) => filesBelow({ dir }))
  )
    .map((full) => toPosix({ path: relative(root, full) }))
    .filter(
      (path) =>
        SOURCE_FILE.test(path) &&
        !DECLARATION_FILE.test(path) &&
        (withTests || !isTestFile({ path }))
    )
    .sort()

const configFor = ({ root }) => [
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
      sourceType: 'module'
    },
    plugins: { local: localRules },
    rules: FAMILY_RULES,
    settings: { literals: { root } }
  }
]

// The kind a message of the family reports, or null for one that is no
// literal finding (a class token, a palette colour).
const kindOf = ({ message }) => {
  if (message.ruleId === RULE.MAGIC_VALUE) return message.messageId
  if (message.ruleId === RULE.TOKEN_VALUES) {
    return message.messageId === RAW_COLOR_MESSAGE_ID ? LITERAL_KIND.RAW_COLOUR : null
  }
  return message.messageId === UI_LITERAL_MESSAGE_ID ? LITERAL_KIND.COPY : null
}

const valueAt = ({ lines, message }) =>
  message.line === message.endLine
    ? lines[message.line - 1].slice(message.column - 1, message.endColumn - 1)
    : lines[message.line - 1].slice(message.column - 1)

// Every literal the family refuses in one file.
const findingsOf = ({ linter, path, root }) => {
  const text = readFileSync(join(root, path), TEXT_ENCODING)
  const lines = text.split(/\r?\n/u)
  return linter
    .verify(text, configFor({ root }), { filename: join(root, path) })
    .map((message) => ({ kind: kindOf({ message }), message }))
    .filter(({ kind }) => kind !== null)
    .map(({ kind, message }) => ({
      kind,
      line: message.line,
      path,
      value: kind === CONTRACT_MESSAGE_ID ? message.message : valueAt({ lines, message })
    }))
}

const countBy = ({ items, key }) =>
  items.reduce((counts, item) => counts.set(key(item), (counts.get(key(item)) ?? 0) + 1), new Map())

const ranked = ({ counts, top }) =>
  [...counts].sort((left, right) => right[1] - left[1]).slice(0, top)

// The report as data: the refused literals, by kind, and the values two or
// more destinations of one app or package repeat.
export const reportLiterals = ({ root = REPO_ROOT } = {}) => {
  const { contract, findings: contractFindings } = readLiteralsContract({ root })
  const files = sourceFilesOf({ root })
  if (contract === null) return { contractFindings, files: files.length, kinds: [], refused: [], repeats: [] }
  const layout = layoutFor({ root })
  const constantFilesIn = constantFilesFor({ root })
  const linter = new Linter({ configType: 'flat', cwd: root })
  const refused = files
    .flatMap((path) => findingsOf({ linter, path, root }))
    .map((item) => ({
      ...item,
      destination: destinationOf({
        constantFilesIn,
        contract,
        kind: item.kind,
        layout,
        path: item.path
      })
    }))
  const kinds = [...new Set(refused.map(({ kind }) => kind))].sort().map((kind) => {
    const items = refused.filter((item) => item.kind === kind)
    return {
      count: items.length,
      destinations: ranked({
        counts: countBy({ items, key: ({ destination }) => destination }),
        top: TOP_DESTINATIONS
      }),
      files: new Set(items.map(({ path }) => path)).size,
      kind
    }
  })
  const shared = refused.filter(({ kind }) => !OWNED_BY_THE_BLOCK.has(kind))
  const repeats = [
    ...shared.reduce((groups, item) => {
      const key = `${item.path.split('/').slice(0, SCOPE_PARTS).join('/')} ${JSON.stringify(item.value)}`
      return groups.set(key, new Set([...(groups.get(key) ?? []), item.destination]))
    }, new Map())
  ]
    .filter(([, destinations]) => destinations.size > 1)
    .map(([value, destinations]) => ({ destinations: destinations.size, value }))
  return { contractFindings, files: files.length, kinds, refused, repeats }
}

const markdownOf = ({ report }) => [
  `Literals report: ${report.refused.length} refused literals in ${new Set(report.refused.map(({ path }) => path)).size} of ${report.files} source files.`,
  ...report.contractFindings.map((finding) => `Contract: ${finding}`),
  '',
  '| Kind | Refused | Files | Top destinations |',
  '| ---- | ------- | ----- | ---------------- |',
  ...report.kinds.map(
    ({ count, destinations, files, kind }) =>
      `| ${kind} | ${count} | ${files} | ${destinations.map(([destination, n]) => `\`${destination}\` (${n})`).join('<br>')} |`
  ),
  '',
  `Values two or more destinations of one app or package repeat: ${report.repeats.length}.`,
  ...report.repeats
    .slice(0, TOP_REPEATS)
    .map(({ destinations, value }) => `- ${value}: ${destinations} destinations`)
]

const main = () => {
  const { values } = parseArgs({
    options: { json: { default: false, type: 'boolean' }, root: { type: 'string' } }
  })
  const report = reportLiterals({ root: values.root ? resolve(values.root) : REPO_ROOT })
  stdout.write(
    `${values.json ? JSON.stringify(report, null, 2) : markdownOf({ report }).join('\n')}\n`
  )
}

if (argv[1] && pathToFileURL(resolve(argv[1])).href === import.meta.url) main()
