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
// The hand-overs (LIT-29) are the repository config's own: the blocks of its
// `eslint.config.mjs` that carry one, over their own files. A literal one of
// them gives a declaration's rule is not refused; it is counted under that
// rule, the one whose detector holds it.
//
// NOT covered: tests and declaration files, which the family does not judge.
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
  CONFIG_FILE,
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

// The source files of every app and package under `root`, repository-relative:
// the ones the family judges, or with `withTests` the test files too (a key
// move rewrites them, LIT-23).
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

// The blocks of a flat config that carry a hand-over (LIT-29), each over its
// own files.
export const handOverBlocksOf = ({ config }) =>
  config
    .filter((block) => (block.settings?.literals?.handOver ?? []).length > 0)
    .map(({ files, ignores, settings }) => ({
      ...(files === undefined ? {} : { files }),
      ...(ignores === undefined ? {} : { ignores }),
      handOver: settings.literals.handOver
    }))

// The family's rules over every file, and each hand-over block over its own.
const configFor = ({ handOver, root }) => [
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
  },
  ...handOver.map(({ handOver: entries, ...scope }) => ({
    ...scope,
    settings: { literals: { handOver: entries, root } }
  }))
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

const familyMessagesOf = ({ config, linter, path, root, text }) =>
  linter
    .verify(text, config, { filename: join(root, path) })
    .map((message) => ({ kind: kindOf({ message }), message }))
    .filter(({ kind }) => kind !== null)

const messageKey = ({ message }) =>
  `${message.line}:${message.column}:${message.ruleId}:${message.messageId}`

// The rule whose hand-over detector holds the reported literal.
const handedRuleOf = ({ entries, message, path, root, sourceCode }) => {
  const at = sourceCode.getIndexFromLoc({ column: message.column - 1, line: message.line })
  return (
    entries.find(({ detector }) =>
      detector({ path: join(root, path), program: sourceCode.ast, settings: { literals: { root } } })
        .some(({ range }) => at >= range[0] && at < range[1])
    )?.rule ?? null
  )
}

// Every literal the family refuses in one file, and every one a hand-over of
// the config gives a declaration's rule: what the family reports with no
// hand-over and does not report with it.
const findingsOf = ({ handOver, linter, path, root }) => {
  const text = readFileSync(join(root, path), TEXT_ENCODING)
  const lines = text.split(/\r?\n/u)
  const reported = familyMessagesOf({ config: configFor({ handOver, root }), linter, path, root, text })
  const refused = reported.map(({ kind, message }) => ({
    kind,
    line: message.line,
    path,
    value: kind === CONTRACT_MESSAGE_ID ? message.message : valueAt({ lines, message })
  }))
  if (handOver.length === 0) return { handed: [], refused }
  const kept = new Set(reported.map(messageKey))
  const unhanded = familyMessagesOf({ config: configFor({ handOver: [], root }), linter, path, root, text })
  const sourceCode = linter.getSourceCode()
  const entries = handOver.flatMap(({ handOver: blockEntries }) => blockEntries)
  const handed = unhanded
    .filter((finding) => !kept.has(messageKey(finding)))
    .map(({ kind, message }) => ({
      kind,
      path,
      rule: handedRuleOf({ entries, message, path, root, sourceCode })
    }))
  return { handed, refused }
}

const countBy = ({ items, key }) =>
  items.reduce((counts, item) => counts.set(key(item), (counts.get(key(item)) ?? 0) + 1), new Map())

const ranked = ({ counts, top }) =>
  [...counts].sort((left, right) => right[1] - left[1]).slice(0, top)

// The literals handed to each rule a hand-over names, with their kinds.
const handedByRule = ({ handed }) =>
  [...new Set(handed.map(({ rule }) => rule))].sort().map((rule) => {
    const items = handed.filter((item) => item.rule === rule)
    return {
      count: items.length,
      kinds: Object.fromEntries(countBy({ items, key: ({ kind }) => kind })),
      rule
    }
  })

// The report as data: the refused literals, by kind; the literals each
// hand-over block of `handOver` gives its rule; and the values two or more
// destinations of one app or package repeat.
export const reportLiterals = ({ handOver = [], root = REPO_ROOT } = {}) => {
  const { contract, findings: contractFindings } = readLiteralsContract({ root })
  const files = sourceFilesOf({ root })
  if (contract === null) {
    return { contractFindings, files: files.length, handed: [], kinds: [], refused: [], repeats: [] }
  }
  const layout = layoutFor({ root })
  const constantFilesIn = constantFilesFor({ root })
  const linter = new Linter({ configType: 'flat', cwd: root })
  const found = files.map((path) => findingsOf({ handOver, linter, path, root }))
  const refused = found
    .flatMap(({ refused: items }) => items)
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
  const handed = handedByRule({ handed: found.flatMap(({ handed: items }) => items) })
  return { contractFindings, files: files.length, handed, kinds, refused, repeats }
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
  `Handed to a declaration's rule (LIT-29): ${report.handed.length === 0 ? 'none' : report.handed.map(({ count, rule }) => `${rule} ${count}`).join(', ')}.`,
  '',
  `Values two or more destinations of one app or package repeat: ${report.repeats.length}.`,
  ...report.repeats
    .slice(0, TOP_REPEATS)
    .map(({ destinations, value }) => `- ${value}: ${destinations} destinations`)
]

// The hand-over blocks of the config at `root`, or none where it holds none.
const handOverAt = async ({ root }) => {
  const file = join(root, CONFIG_FILE)
  return existsSync(file)
    ? handOverBlocksOf({ config: (await import(pathToFileURL(file).href)).default })
    : []
}

const main = async () => {
  const { values } = parseArgs({
    options: { json: { default: false, type: 'boolean' }, root: { type: 'string' } }
  })
  const root = values.root ? resolve(values.root) : REPO_ROOT
  const report = reportLiterals({ handOver: await handOverAt({ root }), root })
  stdout.write(
    `${values.json ? JSON.stringify(report, null, 2) : markdownOf({ report }).join('\n')}\n`
  )
}

if (argv[1] && pathToFileURL(resolve(argv[1])).href === import.meta.url) await main()
