// ---------------------------------------------------------------------------
// approvals — the owner's approval of an SDD change, as the write guard reads
// it. An open change folder, `openspec/changes/<change>/`, may hold
// `approval.json`, written only on the owner's yes (the sdd skill):
//
//   { "change": "<its own folder>", "approvedBy": "...", "date": "YYYY-MM-DD",
//     "words": "<the owner's words>", "ruleFiles": ["<path or narrow glob>"] }
//
// A rule file a record lists is no longer asked about: target.mjs and
// mentions.mjs judge it as any other path of the repository. A record
// grants only
//
//   - from each checkout under which the written file is a rule file, the
//     file's path read relative to that checkout;
//   - while its change is open: a folder directly under `openspec/changes/`
//     other than `archive/`, whose proposal.md says `> **Status:** open`;
//   - when it is well formed (readRecord), its `change` naming its own
//     folder, so a record copied from another change grants nothing;
//   - for a file no entry locks: a rule entry with `"approvable": false`,
//     an approval record and a `.git` (policy.mjs), a user-level file, and
//     a folder written whole, since a glob cannot show that every file the
//     folder holds is listed; an entry that shares a path with a locked
//     glob under any expansion makes the whole record grant nothing.
//
// Every failure grants nothing, so the guard asks as it did before any
// record existed. A record is itself a rule file no approval covers, so
// writing or widening it asks the owner: that prompt is the approval. So
// does a shell write of a change folder itself (policy CHANGE_FOLDER_RULE),
// so no record arrives inside a folder copied, moved or poured in unseen.
// Records count only while the policy's `approvals` says `build`; at
// `stable` none is read, and every rule-file write asks.
// ---------------------------------------------------------------------------

import { GLOB_MODE, globsIntersect, tokensOf } from './globs.mjs'
import {
  APPROVALS_MODE,
  approvalsModeOf,
  GIT_RULE,
  globMatches,
  homeRuleFor,
  isGitPath,
  POLICY_FILE,
  ruleFor,
  rulesOf
} from './policy.mjs'

export const CHANGES_FOLDER = 'openspec/changes'
export const APPROVAL_FILE = 'approval.json'
export const APPROVAL_PLACEHOLDER = `${CHANGES_FOLDER}/<change>/${APPROVAL_FILE}`
export const APPROVAL_CHECK = 'pnpm write-guard:approval'

const ARCHIVE_FOLDER = 'archive'
const PROPOSAL_FILE = 'proposal.md'
const KEYS = Object.freeze([
  'approvedBy',
  'change',
  'date',
  'ruleFiles',
  'words'
])
const COMMENT_KEY = '$comment'
const TEXT_KEYS = Object.freeze(['approvedBy', 'words'])
const DAY = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u
const STATUS_LINE = /^> \*\*Status:\*\* (?<status>\S.*?)\s*$/u
const OPEN = 'open'
const SEPARATOR = '/'
const WILDCARD = '*'
const LEAVES_CHECKOUT = /^(?:\/|~|[a-zA-Z]:)/u
const NOT_SEGMENTS = Object.freeze(['', '.', '..'])
// The cache of one call (decide.mjs forOneCall) is shared with the path
// reader; a symbol keeps the approvals apart from its string keys.
const CACHE = Symbol('approvals')

const isText = ({ value }) =>
  typeof value === 'string' && value.trim() !== ''

const isObject = ({ value }) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const isDay = ({ value }) => {
  const match = typeof value === 'string' ? DAY.exec(value) : null
  if (match === null) return false
  const { day, month, year } = match.groups
  const date = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day))
  )
  return date.toISOString().startsWith(value)
}

const asRule = ({ rule }) => ({ glob: rule.glob, what: rule.what })

const lockedRulesOf = ({ policy }) => [
  GIT_RULE,
  ...rulesOf({ policy }).filter(({ approvable }) => approvable === false)
]

/**
 * The rule that keeps every approval off a checkout-relative path, or
 * undefined: a `.git` segment, or any entry it matches that says
 * `"approvable": false`, whatever order the policy lists them in.
 */
export const lockedRuleFor = ({ policy, relative }) => {
  if (isGitPath({ relative })) return asRule({ rule: GIT_RULE })
  const rule = lockedRulesOf({ policy }).find(({ glob }) =>
    globMatches({ glob, path: relative })
  )
  return rule === undefined ? undefined : asRule({ rule })
}

const policyTokens = ({ glob }) =>
  tokensOf({ glob: glob.toLowerCase(), mode: GLOB_MODE.manifest })

// The locked rules an entry of a record reaches: those it names as a path,
// and every locked glob it shares a path with under some expansion
// (globs.globsIntersect), so `.claude/settings.*` reaches
// `.claude/settings*.json`. The `.git` rule is read by name only: every
// `**` entry could reach a `.git` below it, and the decision refuses a
// `.git` path whatever a record lists.
const reachedLocks = ({ entry, policy }) => {
  const named = lockedRuleFor({ policy, relative: entry })
  const tokens = policyTokens({ glob: entry })
  const shared = lockedRulesOf({ policy })
    .filter((rule) => rule !== GIT_RULE)
    .filter(({ glob }) =>
      globsIntersect({ a: tokens, b: policyTokens({ glob }) })
    )
    .map((rule) => asRule({ rule }))
  return [...(named === undefined ? [] : [named]), ...shared].filter(
    (rule, at, all) =>
      all.findIndex(({ glob }) => glob === rule.glob) === at
  )
}

const entryProblem = ({ entry, policy }) => {
  const shown = `the ruleFiles entry ${JSON.stringify(entry)}`
  if (
    typeof entry !== 'string' ||
    entry === '' ||
    entry.trim() !== entry
  ) {
    return `${shown} is no path`
  }
  if (entry.includes('\\')) {
    return `${shown} holds a backslash; write it with /`
  }
  if (LEAVES_CHECKOUT.test(entry)) {
    return `${shown} is not relative to the checkout`
  }
  const segments = entry.split(SEPARATOR)
  if (segments.some((segment) => NOT_SEGMENTS.includes(segment))) {
    return `${shown} has an empty, . or .. segment`
  }
  if (segments[0].includes(WILDCARD)) {
    return `${shown} has a wildcard in its first segment; name the folder it stays in`
  }
  const reached = reachedLocks({ entry, policy })
  return reached.length === 0
    ? undefined
    : `${shown} reaches ${reached
        .map(({ glob, what }) => `\`${glob}\` (${what})`)
        .join(', ')}, which no approval covers`
}

/**
 * The record `text` of the change folder `change`, read: `{ grants }`, the
 * entries of its ruleFiles, or `{ problem }`, why it grants nothing.
 */
export const readRecord = ({ change, policy, text }) => {
  let record
  try {
    record = JSON.parse(text)
  } catch (error) {
    return { problem: `it is not JSON (${error.message})` }
  }
  if (!isObject({ value: record })) {
    return { problem: 'it is not a JSON object' }
  }
  const unknown = Object.keys(record).filter(
    (key) => key !== COMMENT_KEY && !KEYS.includes(key)
  )
  if (unknown.length > 0) {
    return {
      problem:
        `it holds ${unknown.join(', ')}, which no record has; a record ` +
        `holds ${KEYS.join(', ')} and may hold ${COMMENT_KEY}`
    }
  }
  const missing = KEYS.filter((key) => !Object.hasOwn(record, key))
  if (missing.length > 0)
    return { problem: `it lacks ${missing.join(', ')}` }
  if (record.change !== change) {
    return {
      problem:
        `its change is ${JSON.stringify(record.change)}, not ${change}, ` +
        'the folder it sits in'
    }
  }
  const empty = TEXT_KEYS.find((key) => !isText({ value: record[key] }))
  if (empty !== undefined) return { problem: `its ${empty} is empty` }
  if (!isDay({ value: record.date })) {
    return {
      problem: `its date ${JSON.stringify(record.date)} is no YYYY-MM-DD day`
    }
  }
  const { ruleFiles } = record
  if (!Array.isArray(ruleFiles) || ruleFiles.length === 0) {
    return { problem: 'its ruleFiles is not a non-empty list' }
  }
  const problem = ruleFiles
    .map((entry) => entryProblem({ entry, policy }))
    .find((found) => found !== undefined)
  return problem === undefined ? { grants: [...ruleFiles] } : { problem }
}

const statusOf = ({ text }) =>
  text
    ?.split(/\r?\n/u)
    .map((line) => STATUS_LINE.exec(line))
    .find((match) => match !== null)?.groups.status

/**
 * The verdict on the record of the change folder `change` of the checkout
 * `root`: `{ grants }` or `{ problem }`, or undefined when it holds none.
 */
export const recordAt = ({ change, host, policy, root }) => {
  const folder = `${root}/${CHANGES_FOLDER}/${change}`
  const text = host.readText({ path: `${folder}/${APPROVAL_FILE}` })
  if (text === null) return undefined
  const read = readRecord({ change, policy, text })
  if (read.problem !== undefined) return read
  const status = statusOf({
    text: host.readText({ path: `${folder}/${PROPOSAL_FILE}` })
  })
  if (status === undefined) {
    return {
      problem: `its change has no ${PROPOSAL_FILE} with a Status line`
    }
  }
  return status === OPEN
    ? read
    : { problem: `its change is not open (Status: ${status})` }
}

const canRead = ({ host }) =>
  typeof host.listFolders === 'function' &&
  typeof host.readText === 'function'

const readApprovals = ({ host, policy, root }) =>
  canRead({ host })
    ? host
        .listFolders({ path: `${root}/${CHANGES_FOLDER}` })
        .filter((change) => change.toLowerCase() !== ARCHIVE_FOLDER)
        .sort()
        .flatMap((change) => {
          const verdict = recordAt({ change, host, policy, root })
          return verdict === undefined
            ? []
            : [
                {
                  change,
                  path: `${CHANGES_FOLDER}/${change}/${APPROVAL_FILE}`,
                  ...verdict
                }
              ]
        })
    : []

/**
 * The records of the open changes of the checkout `root`, by change name:
 * `{ change, path, grants }` or `{ change, path, problem }`. Read once per
 * call when `host.cache` is a Map; a host that cannot read the disk has
 * none.
 */
export const approvalsOf = ({ host, policy, root }) => {
  const cache = host.cache
  if (cache !== undefined && !cache.has(CACHE)) cache.set(CACHE, new Map())
  const known = cache?.get(CACHE)
  if (known?.has(root)) return known.get(root)
  const found = readApprovals({ host, policy, root })
  known?.set(root, found)
  return found
}

const lists = ({ approval, relative }) =>
  (approval.grants ?? []).some((glob) =>
    globMatches({ glob, path: relative })
  )

/**
 * Whether the open approvals cover a write of the target `where` (from
 * paths.classify): `{ covered: true }`, `{ covered: false, locked }` when
 * no approval can cover it, or `{ covered: false, misses }`, one entry per
 * checkout under which it is a rule file and no approval lists it.
 * `folder` says the write rewrites a folder whole.
 */
export const coverageOf = ({ folder = false, host, policy, where }) => {
  const home =
    where.homeRelative === undefined
      ? undefined
      : homeRuleFor({ policy, relative: where.homeRelative })
  if (home !== undefined) {
    return { covered: false, locked: { ...home, home: true } }
  }
  const ruled = (where.roots ?? []).filter(
    ({ relative }) => ruleFor({ policy, relative }) !== undefined
  )
  const locked = ruled
    .map(({ relative }) => lockedRuleFor({ policy, relative }))
    .find((rule) => rule !== undefined)
  if (locked !== undefined) return { covered: false, locked }
  if (folder) return { covered: false, locked: { folder: true } }
  if (approvalsModeOf({ policy }) !== APPROVALS_MODE.build) {
    return { covered: false, stable: true }
  }
  const misses = ruled.flatMap(({ relative, root }) => {
    const approvals = approvalsOf({ host, policy, root })
    return approvals.some((approval) => lists({ approval, relative }))
      ? []
      : [{ approvals, relative, root }]
  })
  return ruled.length > 0 && misses.length === 0
    ? { covered: true }
    : { covered: false, misses }
}

/**
 * The coverage of a write the guard found a rule for (`rule`, from
 * target.ruleOf): a folder that holds rule files is never covered, and a
 * folder on disk written by a shell writer (`holds`) is written whole.
 */
export const approvalFor = ({ holds, host, policy, rule, where }) =>
  rule.held === true
    ? { covered: false, locked: { folder: true } }
    : coverageOf({
        folder: holds && host.isDirectory?.({ path: where.path }) === true,
        host,
        policy,
        where
      })

const HOW =
  'An approved SDD change covers a rule file by listing it in the ' +
  `ruleFiles of ${APPROVAL_PLACEHOLDER}, written only on the owner's yes ` +
  `(.claude/skills/sdd/SKILL.md); \`${APPROVAL_CHECK} <path>\` checks one ` +
  'record.'

const lockedWhy = ({ locked }) => {
  if (locked.folder) {
    return (
      'the call writes a folder that holds rule files whole, and no ' +
      'approval can be seen to list every file it holds'
    )
  }
  if (locked.home) {
    return (
      `\`${locked.glob}\` (${locked.what}) is a file of the home ` +
      'folder, outside every checkout'
    )
  }
  return (
    `it matches \`${locked.glob}\` (${locked.what}), which no ` +
    'approval covers'
  )
}

const missText = ({ approvals, relative, root }) => {
  const open = approvals
    .filter(({ grants }) => grants !== undefined)
    .map(({ path }) => path)
  const broken = approvals
    .filter(({ problem }) => problem !== undefined)
    .map(({ path, problem }) => `${path} grants nothing: ${problem}`)
  const head =
    `no open approval of the checkout ${root} lists \`${relative}\`` +
    (open.length === 0 ? '' : ` (open: ${open.join(', ')})`)
  return [head, ...broken].join('; ')
}

const capitalised = ({ text }) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`

/**
 * What an ask before a rule file says about approvals, from the coverage
 * approvalFor gave (undefined when the guard read no single file, such as
 * a pattern it cannot expand).
 */
export const APPROVALS_OFF =
  `Approvals are off: the approvals of ${POLICY_FILE} is not build, so no ` +
  'approval record counts, and the owner answers this ask.'

export const approvalNote = ({ approval }) => {
  if (approval?.stable === true) return APPROVALS_OFF
  if (approval === undefined || (approval.misses ?? []).length === 0) {
    return approval?.locked === undefined
      ? 'No approval covers it: the write guard cannot tell which rule ' +
          'files the call writes.'
      : `No approval can cover it: ${lockedWhy({ locked: approval.locked })}.`
  }
  return `${capitalised({
    text: approval.misses.map((miss) => missText(miss)).join('; ')
  })}. ${HOW}`
}
