// ---------------------------------------------------------------------------
// prune-worktrees.detect — the pure decisions behind worktrees:prune.
//
// The caller runs git and hands over what it printed; these functions only
// read it and decide: the options, the worktree list, the branches and their
// upstreams, a worktree's status and hidden files, the main checkout's local
// changes, why git refused a fast-forward, the install a fast-forward that
// changed the lockfile runs, and every line the command prints. No
// filesystem and no git here.
// ---------------------------------------------------------------------------

import { resolve } from 'node:path'
import {
  AGENT_TOOLING_DIR,
  AGE_WIDTH,
  BRANCH_PREFIX,
  CLAUDE_APP_DIR,
  DAY_MS,
  DETACHED_BRANCH,
  FETCH_SECONDS,
  FETCH_SECONDS_VARIABLE,
  FIELD_SEPARATOR,
  GONE,
  HIDDEN_TAG,
  HINT_PREFIX,
  IGNORED_PREFIX,
  INSTALL_ARGS,
  INSTALL_NOT_COVERED,
  INSTALL_SECONDS,
  INSTALL_SECONDS_VARIABLE,
  LABEL,
  LEFTOVER_FIELDS,
  LISTED_IGNORED,
  LOCKFILE,
  NOT_COVERED,
  NOT_LEFTOVERS,
  NO_BRANCH,
  OPTION,
  ORPHAN,
  ORPHAN_GRACE_MS,
  ORPHAN_LISTED_FILES,
  REASON,
  REBUILT_ANYWHERE,
  REBUILT_AT_ROOTS,
  REBUILT_FILE,
  REBUILT_PREFIXES,
  REMOTE,
  REMOTES_PREFIX,
  REMOTE_PREFIX,
  RENAMED,
  SEVERAL_BRANCHES,
  SKILL_REGISTRY_FILES,
  STATUS_COLUMNS,
  UNAGED,
  WORKSPACE_GROUPS,
  WORKSPACE_ROOT_DEPTH
} from './prune-worktrees.constant.mjs'
export {
  AGENT_TOOLING_DIR,
  BRANCH_PREFIX,
  DIVERGED,
  FETCH_SECONDS_VARIABLE,
  INSTALL_NOT_COVERED,
  INSTALL_SECONDS_VARIABLE,
  LABEL,
  LEFTOVERS_NAME,
  LOCAL_CHANGES,
  LOCKFILE,
  NESTED_RUN_VARIABLE,
  NOT_COVERED,
  ORPHAN_GRACE_MS,
  REASON,
  REMOTE,
  UPSTREAM_FORMAT
} from './prune-worktrees.constant.mjs'

// `fallback`, or the positive number of seconds `variable` names; any other
// value, an empty one included, throws, naming the variable and it.
const secondsFrom = ({ env, fallback, variable }) => {
  const value = env[variable]
  if (value === undefined) return fallback
  const seconds = Number(value)
  if (value.trim() === '' || !Number.isFinite(seconds) || seconds <= 0) {
    throw new Error(
      `${variable} must be a positive number of seconds, not "${value}"`
    )
  }
  return seconds
}

// 30, or the positive number of seconds FETCH_SECONDS_VARIABLE names.
export const fetchSecondsFrom = ({ env }) =>
  secondsFrom({
    env,
    fallback: FETCH_SECONDS,
    variable: FETCH_SECONDS_VARIABLE
  })

// 120, or the positive number of seconds INSTALL_SECONDS_VARIABLE names.
export const installSecondsFrom = ({ env }) =>
  secondsFrom({
    env,
    fallback: INSTALL_SECONDS,
    variable: INSTALL_SECONDS_VARIABLE
  })

const installCommand = `pnpm ${INSTALL_ARGS.join(' ')}`
const retryCommand = installCommand

// The command and arguments that run the install: through cmd.exe on
// Windows, where pnpm is a `.cmd` only a shell starts, and `pnpm` itself
// elsewhere.
export const installCommandOf = ({ comspec, platform }) =>
  platform === 'win32'
    ? {
        args: ['/d', '/s', '/c', 'pnpm', ...INSTALL_ARGS],
        command: comspec ?? 'cmd.exe'
      }
    : { args: [...INSTALL_ARGS], command: 'pnpm' }

// What a finished install run says about itself: `installed`, or `failed`
// with why, from what `runBounded` resolved.
export const installOutcomeOf = ({ run, seconds }) => {
  if (run.timedOut)
    return { state: 'failed', why: `did not finish within ${seconds} s` }
  if (run.error)
    return {
      state: 'failed',
      why: `could not start: ${run.error.message}`
    }
  if (run.code !== 0) return { state: 'failed', why: `exited ${run.code}` }
  return { state: 'installed' }
}

// A path in one spelling: forward slashes, and on Windows one letter case.
export const samePath = ({ path }) => {
  const forward = resolve(path).replaceAll('\\', '/')
  return process.platform === 'win32' ? forward.toLowerCase() : forward
}

// `--dry-run`, `--quiet` and `--finish-orphans`; any other option throws,
// naming it.
export const optionsFrom = ({ argv }) => {
  const given = argv.slice(2)
  const unknown = given.filter(
    (option) => !Object.values(OPTION).includes(option)
  )
  if (unknown.length > 0) {
    throw new Error(
      `unknown option ${unknown.join(', ')}; it takes ` +
        `${OPTION.DRY_RUN}, ${OPTION.QUIET} and ${OPTION.FINISH_ORPHANS}`
    )
  }
  return {
    dryRun: given.includes(OPTION.DRY_RUN),
    finishOrphans: given.includes(OPTION.FINISH_ORPHANS),
    quiet: given.includes(OPTION.QUIET)
  }
}

// Every worktree `git worktree list --porcelain` printed, as its path, its
// HEAD commit, its branch and, when it is locked, the lock with its reason,
// the main checkout first; a detached checkout reads `(detached)`.
export const parseWorktrees = ({ porcelain }) =>
  porcelain.split(/\r?\n\r?\n/).flatMap((block) => {
    const path = (block.match(/^worktree (.+)$/m) ?? [])[1]
    if (!path) return []
    const branch = (
      (block.match(/^branch (.+)$/m) ?? [])[1] ?? DETACHED_BRANCH
    ).replace(BRANCH_PREFIX, '')
    const head = (block.match(/^HEAD (\S+)$/m) ?? [])[1]
    const lock = block.match(/^locked(?: (.+))?$/m)
    return [
      lock
        ? { branch, head, lock: { reason: lock[1] }, path }
        : { branch, head, path }
    ]
  })

// The default branch `origin/HEAD` names, given as its full ref: its local
// name, its remote-tracking name and that ref.
export const defaultBranchOf = ({ ref }) => {
  const tracking = ref.replace(REMOTES_PREFIX, '')
  return {
    branch: tracking.replace(REMOTE_PREFIX, ''),
    ref: tracking,
    upstream: ref
  }
}

// Every local branch with its tip, its upstream ref and its
// `[gone]`/`[ahead 1]` tracking state; a branch with no upstream reads an
// empty ref.
export const parseUpstreams = ({ listing }) =>
  new Map(
    listing
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [ref, sha, upstream = '', track = ''] =
          line.split(FIELD_SEPARATOR)
        return [ref.replace(BRANCH_PREFIX, ''), { sha, track, upstream }]
      })
  )

// The local branch names of a `git for-each-ref --format=%(refname)` list.
export const parseBranchNames = ({ listing }) =>
  new Set(
    listing
      .split(/\r?\n/)
      .filter(Boolean)
      .map((ref) => ref.replace(BRANCH_PREFIX, ''))
  )

// The reason a worktree is kept that needs no read inside it, or null.
// `registered` is every registered worktree path, in one spelling.
export const structuralReason = ({
  current,
  defaultBranch,
  isMain,
  registered,
  upstream,
  worktree
}) => {
  const path = samePath({ path: worktree.path })
  if (isMain) return REASON.MAIN
  if (path === current) return REASON.CURRENT
  if (worktree.lock) return REASON.LOCKED
  if (path.includes(CLAUDE_APP_DIR)) return REASON.CLAUDE_APP
  if (registered.some((other) => other.startsWith(`${path}/`))) {
    return REASON.HOLDS_WORKTREE
  }
  if (worktree.branch === DETACHED_BRANCH) return REASON.DETACHED
  if (!upstream?.upstream) return REASON.NO_UPSTREAM
  if (upstream.upstream === defaultBranch.upstream) {
    return REASON.TRACKS_DEFAULT
  }
  if (upstream.track !== GONE) return REASON.UPSTREAM_PRESENT
  return null
}

const isAtRoot = ({ at, segments }) =>
  at === 0 ||
  (at === WORKSPACE_ROOT_DEPTH && WORKSPACE_GROUPS.has(segments[0]))

const isRebuilt = ({ entry }) => {
  const segments = entry.replace(/\/$/, '').split('/')
  const inDirectory = segments.slice(
    0,
    entry.endsWith('/') ? undefined : -1
  )
  return (
    inDirectory.some(
      (segment, at) =>
        REBUILT_ANYWHERE.has(segment) ||
        (REBUILT_AT_ROOTS.has(segment) && isAtRoot({ at, segments }))
    ) ||
    REBUILT_PREFIXES.some((prefix) => entry.startsWith(prefix)) ||
    REBUILT_FILE.test(entry)
  )
}

// A worktree's `git status --porcelain -z --ignored=matching`: whether
// anything is modified or untracked, and each path an ignore pattern
// matches, a matched directory as one entry ending in `/`, that nothing
// writes again.
export const statusOf = ({ porcelain }) => {
  const entries = porcelain.split('\0').filter(Boolean)
  const ignored = entries
    .filter((entry) => entry.startsWith(IGNORED_PREFIX))
    .map((entry) => entry.slice(IGNORED_PREFIX.length))
  return {
    dirty: ignored.length < entries.length,
    unrebuilt: ignored.filter((entry) => !isRebuilt({ entry }))
  }
}

// Whether what an ignored entry under `.atl/` holds is the skill registry
// and nothing else. `items` is what the caller found there on disk, by name
// under `.atl/` and whether it is a regular file: the children of `.atl/`
// when the entry is the directory itself, else the one path it names. A
// name the registry does not hold, or one that is not a regular file, a link
// or a directory included, is something else, and so is an empty list.
export const isSkillRegistry = ({ items }) =>
  items.length > 0 &&
  items.every(({ file, name }) => file && SKILL_REGISTRY_FILES.has(name))

// The files of an orphan folder's walk (`files`, each by its path below the
// folder) that are no install or build output, by the rule a worktree's
// ignored paths follow, and no part of an `.atl/` holding only the skill
// registry (`atl`, its children): what only the branch's tip may still hold.
export const notRebuilt = ({ atl, files }) => {
  const registry = isSkillRegistry({ items: atl })
  return files.filter(
    ({ path }) =>
      !isRebuilt({ entry: path }) &&
      !(registry && path.startsWith(AGENT_TOOLING_DIR))
  )
}

// Every tracked file a `git ls-files -v -z` listing marks assume-unchanged
// or skip-worktree: `git status` and `git worktree remove` skip both, so an
// edit to one is invisible to them and lost with the worktree.
export const hiddenOf = ({ listing }) =>
  listing
    .split('\0')
    .filter((entry) => HIDDEN_TAG.test(entry))
    .map((entry) => entry.replace(HIDDEN_TAG, ''))

export const listDetail = ({ entries, limit = LISTED_IGNORED }) => {
  const listed = entries.slice(0, limit).join(', ')
  const more = entries.length - limit
  return more > 0 ? `${listed} and ${more} more` : listed
}

// Every tracked path a `git status --porcelain -z --untracked-files=no`
// shows, staged or not, a line-ending-only change included; the source
// entry that follows a rename or a copy is not a path of its own.
export const localChangesOf = ({ porcelain }) => {
  // Whether the next entry is the source of the rename or copy before it.
  const next = { isSource: false }
  return porcelain
    .split('\0')
    .filter(Boolean)
    .filter((entry) => {
      const isPath = !next.isSource
      next.isSource = isPath && RENAMED.test(entry)
      return isPath
    })
    .map((entry) => entry.slice(STATUS_COLUMNS))
}

// Why git refused: its first line that is not a hint, followed by the files
// it lists, one per tab-indented line.
export const refusalOf = ({ error }) => {
  const lines = String(error.stderr ?? error.message).split(/\r?\n/u)
  const reason =
    lines.find(
      (line) => line.trim() !== '' && !line.startsWith(HINT_PREFIX)
    ) ?? error.message
  const files = lines
    .filter((line) => line.startsWith('\t'))
    .map((line) => line.trim())
  return files.length > 0
    ? `${reason} ${listDetail({ entries: files })}`
    : reason
}

const commits = ({ count }) => `${count} commit${count === 1 ? '' : 's'}`

// The line for the main checkout, or null when it sits at the default
// branch.
const mainLine = ({ dryRun, main }) => {
  if (main === undefined) return null
  const where = `the main checkout ${main.path}`
  if (main.branch !== undefined) {
    return `${LABEL}: left ${where} on ${main.branch}, not ${main.wanted}`
  }
  if (main.behind === 0) return null
  const by = `by ${commits({ count: main.behind })} to ${main.ref}`
  if (main.moved) return `${LABEL}: fast-forwarded ${where} ${by}`
  if (main.detail === undefined) {
    return `${LABEL}: would fast-forward ${where} ${by}`
  }
  return (
    `${LABEL}: ${dryRun ? 'would leave' : 'left'} ${where} ` +
    `${commits({ count: main.behind })} behind ${main.ref}: ${main.detail}`
  )
}

const decisionLine = ({ dryRun, result }) => {
  const branch =
    result.branch === DETACHED_BRANCH ? 'detached' : result.branch
  const where = `${result.orphan ? `${ORPHAN} ` : ''}${result.path} (${branch})`
  if (result.kept) {
    const detail = result.detail ? `: ${result.detail}` : ''
    return `${LABEL}: kept ${where}: ${result.kept}${detail}`
  }
  const verb = dryRun ? 'would remove' : 'removed'
  const leftover = result.leftover
    ? `; its directory stays: ${result.leftover}`
    : ''
  const kept = result.detail ? `; its branch stays: ${result.detail}` : ''
  return `${LABEL}: ${verb} ${where}${leftover}${kept}`
}

const summaryLine = ({ dryRun, results }) => {
  const kept = results.filter(({ kept: reason }) => reason)
  const counts = kept.reduce(
    (tally, { kept: reason }) =>
      tally.set(reason, (tally.get(reason) ?? 0) + 1),
    new Map()
  )
  const byReason = [...counts]
    .map(([reason, count]) => `${reason} ${count}`)
    .join(', ')
  const verb = dryRun ? 'would remove' : 'removed'
  return (
    `${LABEL}: ${verb} ${results.length - kept.length}, ` +
    `kept ${kept.length}; by reason: ${byReason || 'none'}`
  )
}

const notCovered = ({ dryRun, install }) => {
  if (!dryRun) return []
  const more = install === undefined ? '' : `; ${INSTALL_NOT_COVERED}`
  return [`${LABEL}: not covered: ${NOT_COVERED}${more}`]
}

// The install's line, or null: a dry run's and a finished install's are
// left out under `--quiet`, a failed one never is.
const installLine = ({ dryRun, install, main, quiet }) => {
  if (install === undefined) return null
  const where = `in ${main.path}`
  if (install.state === 'failed') {
    const changed = dryRun ? 'changes with the fast-forward' : 'changed'
    return (
      `${LABEL}: ${LOCKFILE} ${changed} and ${installCommand} ${install.why}; ` +
      `run \`${retryCommand}\` ${where}`
    )
  }
  if (quiet) return null
  return install.state === 'would'
    ? `${LABEL}: ${LOCKFILE} changes with the fast-forward, so it would ` +
        `run ${installCommand} ${where}`
    : `${LABEL}: ${LOCKFILE} changed, so it ran ${installCommand} ${where}`
}

// The line an install that rewrote the lockfile in the main checkout adds,
// under `--quiet` too, or null. It never offers `git checkout --`, which in
// a checkout other worktrees share has wiped other sessions' work.
const rewroteLine = ({ install, main }) =>
  install?.rewrote
    ? `${LABEL}: ${installCommand} rewrote ${LOCKFILE} in ${main.path}; ` +
      'commit it on a branch, or run ' +
      `\`git restore --source=HEAD -- ${LOCKFILE}\` (this discards the ` +
      "install's lockfile change)"
    : null

// Every kept worktree but the main checkout and the one the command runs in,
// with a known commit time, oldest first: the whole days since its HEAD
// commit, its path, its branch and its reason, under a heading line; no line
// when there is none.
const ageLines = ({ now, results }) => {
  const aged = results
    .filter(
      ({ committedAt, kept }) =>
        kept && !UNAGED.has(kept) && committedAt !== undefined
    )
    .sort((one, other) => one.committedAt - other.committedAt)
  if (aged.length === 0) return []
  return [
    `${LABEL}: worktrees kept, by the age of their last commit, oldest first:`,
    ...aged.map((result) => {
      const days = Math.floor((now - result.committedAt) / DAY_MS)
      const branch =
        result.branch === DETACHED_BRANCH ? 'detached' : result.branch
      return (
        `${LABEL}: ${String(days).padStart(AGE_WIDTH)} d  ` +
        `${result.path} (${branch}): ${result.kept}`
      )
    })
  ]
}

// The line for the marker a `--finish-orphans` run wrote at `marker`, or
// null when it wrote none.
const markerLine = ({ marker }) =>
  marker
    ? `${LABEL}: every run finishes orphan folders from now on: ` +
      `${resolve(marker).replaceAll('\\', '/')} was written.`
    : null

// One line per worktree, a kept one left out under `--quiet`; outside
// `--quiet`, the kept worktrees by age (`ageLines`, at `now`); the main
// checkout's line when it was behind or off the default branch, the
// install's line after a fast-forward that changed the lockfile and the
// line of an install that rewrote it, the summary line, and for a dry run
// what it does not cover.
export const reportLines = ({
  dryRun,
  install,
  main,
  marker,
  now = Date.now(),
  quiet,
  results
}) => [
  ...results
    .filter((result) => !quiet || !result.kept)
    .map((result) => decisionLine({ dryRun, result })),
  ...(quiet ? [] : ageLines({ now, results })),
  ...[
    mainLine({ dryRun, main }),
    installLine({ dryRun, install, main, quiet }),
    rewroteLine({ install, main }),
    markerLine({ marker })
  ].filter((line) => line !== null),
  summaryLine({ dryRun, results }),
  ...notCovered({ dryRun, install })
]

const isLeftover = (record) =>
  typeof record === 'object' &&
  record !== null &&
  LEFTOVER_FIELDS.every(
    (field) => typeof record[field] === 'string' && record[field] !== ''
  )

// The records of a leftover record file's `text` ({ records }), or why it
// cannot be read ({ problem }).
export const parseLeftovers = ({ text }) => {
  const parsed = (() => {
    try {
      return { records: JSON.parse(text) }
    } catch (error) {
      return { problem: error.message }
    }
  })()
  if ('problem' in parsed) return parsed
  const { records } = parsed
  return Array.isArray(records) && records.every(isLeftover)
    ? { records }
    : { problem: NOT_LEFTOVERS }
}

// The line a run prints for a leftover record file at `path` it cannot read.
export const leftoversUnreadableLine = ({ path, problem }) =>
  `${LABEL}: the leftover record ${path} cannot be read, so no folder is finished from it: ${problem}`

// The line a run prints when it cannot write the leftover record file at
// `path` (`error`, the reason), for the folder at `folder` when it was
// recording one.
export const leftoversWriteLine = ({ error, folder, path }) =>
  folder
    ? `${LABEL}: the folder ${folder} a removal left could not be recorded in ${path}: ${error}`
    : `${LABEL}: the leftover record ${path} could not be written: ${error}`

// The detail of an orphan folder kept for the files nothing writes again it
// holds (`paths`): the first ORPHAN_LISTED_FILES in order, and a count of the
// rest.
export const heldDetail = ({ paths }) =>
  listDetail({ entries: paths.toSorted(), limit: ORPHAN_LISTED_FILES })

// Whether one of `registered`, registered worktree paths in any spelling,
// sits inside the folder at `path`.
export const holdsRegistered = ({ path, registered }) => {
  const inside = `${samePath({ path })}/`
  return registered.some((other) =>
    samePath({ path: other }).startsWith(inside)
  )
}

// The decision for one orphan folder: finishable (`kept: null`) when exactly
// one local branch's last path segment is the folder's name, no registered
// worktree sits inside the folder, the folder holds no `.git` at
// any depth (`inspect`, read only when it comes to that: the folder's walk,
// or null when it could not be read), that branch is checked out in no
// registered worktree, is not the default branch (`defaultBranch`, its name),
// its tip is reachable from the default branch, the newest write inside the
// folder (`inspect().newest`) is more than ORPHAN_GRACE_MS before `now`, and
// every file of the walk that is no output (`notRebuilt`) is one the tip holds
// (`foreign`, given those files and the tip: the paths of the ones it does
// not hold, or null when they could not be compared); otherwise kept with the
// reason. `path` is the folder in forward slashes, `registered` the
// registered worktree paths and `upstreams` every local branch with its tip.
// The tip is the one the branch is deleted at. A folder a removal left
// (`recorded`, its record) is judged by the record's branch and tip instead,
// whatever its name, and is marked `recorded`; that tip was in the default
// branch when the record was written, and its branch is already deleted.
export const decideOrphan = ({
  checkedOut,
  defaultBranch,
  foreign = ({ files }) => files.map(({ path: file }) => file),
  inspect = () => ({ atl: [], files: [], git: false, newest: 0 }),
  merged,
  now = Date.now(),
  path,
  recorded,
  registered,
  upstreams
}) => {
  const orphan = { orphan: true, path }
  const name = path.split('/').at(-1)
  const matches = recorded
    ? [recorded.branch]
    : [...upstreams.keys()].filter(
        (branch) => branch.split('/').at(-1) === name
      )
  if (matches.length === 0) {
    return { ...orphan, branch: NO_BRANCH, kept: REASON.ORPHAN_NO_BRANCH }
  }
  if (matches.length > 1) {
    return {
      ...orphan,
      branch: SEVERAL_BRANCHES,
      detail: matches.join(', '),
      kept: REASON.ORPHAN_AMBIGUOUS
    }
  }
  const [branch] = matches
  const judged = recorded
    ? { ...orphan, branch, recorded: true, sha: recorded.sha }
    : { ...orphan, branch, sha: upstreams.get(branch).sha }
  if (holdsRegistered({ path, registered })) {
    return { ...judged, kept: REASON.HOLDS_WORKTREE }
  }
  const walked = inspect()
  if (walked === null) return { ...judged, kept: REASON.UNREADABLE }
  if (walked.git) return { ...judged, kept: REASON.ORPHAN_HOLDS_GIT }
  if (branch === defaultBranch) {
    return { ...judged, kept: REASON.ORPHAN_DEFAULT_BRANCH }
  }
  if (checkedOut.has(branch)) {
    return { ...judged, kept: REASON.ORPHAN_CHECKED_OUT }
  }
  if (!recorded && !merged.has(branch)) {
    return { ...judged, kept: REASON.ORPHAN_NOT_MERGED }
  }
  if (now - walked.newest <= ORPHAN_GRACE_MS) {
    return { ...judged, kept: REASON.ORPHAN_YOUNG }
  }
  const held = foreign({
    files: notRebuilt({ atl: walked.atl, files: walked.files }),
    sha: judged.sha
  })
  if (held === null) return { ...judged, kept: REASON.UNREADABLE }
  if (held.length > 0) {
    return {
      ...judged,
      detail: heldDetail({ paths: held }),
      kept: REASON.ORPHAN_HOLDS_FILES
    }
  }
  return { ...judged, kept: null }
}

// The line printed before a removal starts, `removing <path> (<branch>)`:
// a run ended inside the removal leaves it as its last line.
export const removingLine = ({ worktree }) => {
  const branch =
    worktree.branch === DETACHED_BRANCH ? 'detached' : worktree.branch
  const path = resolve(worktree.path).replaceAll('\\', '/')
  const what = worktree.orphan ? `${ORPHAN} ` : ''
  return `${LABEL}: removing ${what}${path} (${branch})`
}

// The line a failed run ends with, on stderr: git's message, then what the
// run had removed before it failed, the worktrees its report listed above;
// when it removed none, that a removal had started if one was announced, else
// that nothing was removed. A dry run removes nothing.
export const failureLine = ({
  dryRun = false,
  message,
  results = [],
  started = false
}) => {
  const removed = dryRun ? 0 : results.filter(({ kept }) => !kept).length
  if (removed === 0 && started) {
    return (
      `${LABEL}: ${message} — a removal had started; the last "removing" ` +
      'line above names it.'
    )
  }
  if (removed === 0) return `${LABEL}: ${message} — nothing was removed.`
  const worktrees =
    removed === 1 ? '1 worktree was' : `${removed} worktrees were`
  return (
    `${LABEL}: ${message} — ${worktrees} removed before it failed, ` +
    'listed above.'
  )
}

// What a run whose fetch outlasted its bound of `seconds` prints, `--quiet`
// or not: it judged nothing, so it removed and moved nothing.
export const skippedLines = ({ dryRun, seconds }) => [
  `${LABEL}: skipped: git fetch --prune ${REMOTE} did not finish within ` +
    `${seconds} s, so no worktree was removed and the main checkout was ` +
    'not moved',
  ...notCovered({ dryRun })
]
