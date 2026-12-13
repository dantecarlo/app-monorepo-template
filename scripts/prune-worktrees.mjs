#!/usr/bin/env node
// ---------------------------------------------------------------------------
// worktrees:prune — removes the linked worktree of every branch a pull
// request merged, and that branch, then fast-forwards the main checkout.
//
// It starts with `git fetch --prune origin`, stopped after 30 s or the
// seconds PRUNE_WORKTREES_FETCH_SECONDS names, with every process it
// started, a remote helper or an ssh command included (`runBounded` of
// scripts/agent-harness/reaper/, `taskkill /T /F` on Windows); a fetch
// stopped there skips the prune and the fast-forward, says so in one line
// and exits 0. After
// it, the default branch is the one `origin/HEAD` names. A linked worktree
// is removed only when it is not the main checkout, not the worktree this
// runs in, not under `.claude/worktrees/` (the Claude app manages those),
// is not locked, holds no other registered worktree inside it, is on a
// branch whose upstream reads `[gone]` (the forge deletes a pull request's
// head branch on merge), has an empty `git status --porcelain
// --untracked-files=all`, marks no tracked file skip-worktree or
// assume-unchanged (whose edits `git status` and `git worktree remove`
// cannot see), holds no ignored file outside what an install, a build or
// the next session writes again (an `.atl/` that holds only the two files
// of the skill registry included), its HEAD is reachable from the default
// branch, those reads inside it still pass when they run again just before
// its removal, and a plain `git worktree remove` accepts it. Its branch is
// then deleted only while its tip is still the commit it was judged at.
// Every other worktree is kept and printed with the reason. `git status`
// compares bytes as git does, so a file that differs
// only in its line endings, where git counts that as a change, is a local
// change and keeps its worktree.
//
// Last, the main checkout is fast-forwarded to the default branch when it
// is on that branch (`git merge --ff-only`), so the hooks it serves run the
// default branch's code. Any tracked local change in it, staged or not, a
// line-ending-only one included, blocks the fast-forward, and so does
// whatever makes git refuse (a local commit, an untracked file it would
// overwrite); the checkout then stays where it is, and the line says how
// far behind it is and why. The fast-forward fires the main checkout's own
// post-merge, so it runs with NESTED_RUN_VARIABLE set, and a run that finds
// it set exits at once. `--dry-run` prints the same decisions and removes
// or moves nothing, then what it does not cover; it predicts git's refusal
// to fast-forward from an ancestry check and a dry run of the checkout
// (`git read-tree -m -u --dry-run`) against a refreshed copy of the index,
// so it names a local commit or an untracked file the fast-forward would
// overwrite, never a file whose timestamp alone changed, and takes no lock
// in the main checkout. A fast-forward that changes pnpm-lock.yaml then runs
// `pnpm install` in the main checkout, through `runBounded` and stopped with
// its tree after 120 s or the seconds PRUNE_WORKTREES_INSTALL_SECONDS names,
// so the pinned MCP entries and every other dependency follow the lockfile
// the checkout now holds; an install that fails or is stopped prints one
// line with the `pnpm install` to run, and the run still exits 0. An install
// that rewrites pnpm-lock.yaml, as a plain `pnpm install` may, adds one line
// saying so: commit it on a branch, or discard it with `git restore
// --source=HEAD -- pnpm-lock.yaml`. The bound is read
// only when an install is due: a value that is not a positive number then
// skips the install with the same line, and a fast-forward that leaves the
// lockfile as it was installs nothing and never reads it. A dry run says it would
// install. `--quiet` prints the removals, the main checkout's line, an
// install's failure and the summary line only.
//
// A repository with no `origin` remote has no merged branch to read, so a
// run there prints one line and exits 0. Every other failure exits 1.
//
// `.husky/post-merge` runs it with `--quiet` after a local merge or pull,
// and fails when it does, so a failure is seen; a post-merge hook never
// undoes the merge.
// This file runs git and touches the disk; every decision it takes from
// what git printed is in prune-worktrees.detect.mjs.
//
// Not covered (NOT_COVERED, the last line of a dry run): a dry run still
// runs `git fetch --prune origin`, which it needs to read a `[gone]`
// upstream; on Windows, a worktree another process holds as its current
// directory is emptied and unregistered while its directory stays; the
// prune runs in the foreground, so the merge that started it waits for it,
// for its fetch up to the bound; on Windows a fetch stopped at the bound
// ends without git's own cleanup, its remote helper ended with it; and an
// ignored file written in
// the moment between the check just before a removal and git's own removal
// goes with the worktree.
//
// Usage:
//   node scripts/prune-worktrees.mjs
//   node scripts/prune-worktrees.mjs --dry-run
//   node scripts/prune-worktrees.mjs --quiet
//   PRUNE_WORKTREES_INSTALL_SECONDS=300 node scripts/prune-worktrees.mjs
// ---------------------------------------------------------------------------

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { removePath } from '@app/tooling/remove-path'

import { runBounded } from './agent-harness/reaper/bounded-child.mjs'
import { takeLock } from './agent-harness/reaper/lock.mjs'
import { gitFreeEnv } from './git-free-env.mjs'
import {
  AGENT_TOOLING_DIR,
  BRANCH_PREFIX,
  decideOrphan,
  defaultBranchOf,
  DIVERGED,
  failureLine,
  fetchSecondsFrom,
  heldDetail,
  hiddenOf,
  holdsRegistered,
  installCommandOf,
  installOutcomeOf,
  installSecondsFrom,
  isSkillRegistry,
  LABEL,
  LEFTOVERS_NAME,
  leftoversUnreadableLine,
  leftoversWriteLine,
  listDetail,
  LOCAL_CHANGES,
  localChangesOf,
  LOCKFILE,
  NESTED_RUN_VARIABLE,
  notRebuilt,
  optionsFrom,
  parseBranchNames,
  parseLeftovers,
  parseUpstreams,
  parseWorktrees,
  REASON,
  refusalOf,
  REMOTE,
  removingLine,
  reportLines,
  samePath,
  skippedLines,
  statusOf,
  structuralReason,
  UPSTREAM_FORMAT
} from './prune-worktrees.detect.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

const REMOTE_HEAD = `refs/remotes/${REMOTE}/HEAD`
const LOCK_NAME = 'prune-worktrees.lock'
const MARKER_NAME = 'prune-finish-orphans.enabled'
const NO_REMOTE_LINE = `prune-worktrees: no ${REMOTE} remote, so nothing to prune`
// 64 MiB of git output.
const GIT_OUTPUT_BYTES = 67_108_864
const INT32_BYTES = 4
const nothing = () => {}
const MS_PER_SECOND = 1000
// `git merge-base --is-ancestor` exits 1 when the first commit is not an
// ancestor of the second; any other failure is an error.
const NOT_ANCESTOR = 1
// The index a dry run copies, and the scratch directory that holds the copy.
const INDEX_FILE = 'index'
const INDEX_COPY_PREFIX = 'prune-worktrees-index-'

// One git command run in `cwd` without the GIT_* variables a hook exports,
// which would otherwise point it at the hook's repository, and with
// NESTED_RUN_VARIABLE set for any hook it fires. Its output, trimmed; a
// failure throws git's own message, its stderr kept on the error.
// `trim: false` keeps the output whole, the leading space of a porcelain
// status line included. A git that exits non-zero leaves its exit code on
// the error as `status`. `env` adds variables after the GIT_* ones are
// dropped, as GIT_INDEX_FILE for a copy of the index.
const gitEnv = ({ env = {} } = {}) => ({
  ...gitFreeEnv(),
  ...env,
  [NESTED_RUN_VARIABLE]: '1'
})

const gitFailure = ({ args, cwd, status, stderr }) =>
  Object.assign(new Error(`git ${args.join(' ')} failed in ${cwd}: ${stderr}`), {
    status,
    stderr
  })

const git = ({ args, cwd, env, trim = true }) => {
  try {
    const output = execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      env: gitEnv({ env }),
      maxBuffer: GIT_OUTPUT_BYTES,
      stdio: ['ignore', 'pipe', 'pipe']
    })
    return trim ? output.trim() : output
  } catch (error) {
    throw gitFailure({
      args,
      cwd,
      status: error.status,
      stderr: String(error.stderr || error.message).trim()
    })
  }
}

// `git fetch --prune origin`, stopped after `seconds`, rounded up to the
// whole milliseconds Node takes, with every process it started: true when
// it finished, false when it was stopped. A fetch git fails throws.
const fetchOrigin = async ({ root, seconds }) => {
  const args = ['fetch', '--quiet', '--prune', REMOTE]
  const run = await runBounded({
    args,
    command: 'git',
    cwd: root,
    env: gitEnv(),
    timeoutMs: Math.ceil(seconds * MS_PER_SECOND)
  })
  if (run.timedOut) return false
  if (run.error || run.code !== 0) throw fetchFailureOf({ args, cwd: root, run })
  return true
}

// The error of a fetch that `runBounded` saw fail: git's stderr, else the
// spawn's own error, else the exit code.
export const fetchFailureOf = ({ args, cwd, run }) =>
  gitFailure({
    args,
    cwd,
    status: run.code,
    stderr: run.stderr.trim() || run.error?.message || `exited ${run.code}`
  })

// Every worktree of the repository `root` belongs to, the main checkout
// first.
const listWorktrees = ({ root }) =>
  parseWorktrees({
    porcelain: git({
      args: ['worktree', 'list', '--porcelain'],
      cwd: root
    })
  })

// The default branch `origin/HEAD` names. Unset, it throws with the command
// that sets it.
const readDefaultBranch = ({ root }) => {
  const ref = (() => {
    try {
      return git({
        args: ['symbolic-ref', '--quiet', REMOTE_HEAD],
        cwd: root
      })
    } catch {
      throw new Error(
        `${REMOTE}/HEAD names no branch, so the default branch is unknown; ` +
          `run git remote set-head ${REMOTE} --auto`
      )
    }
  })()
  return defaultBranchOf({ ref })
}

const readUpstreams = ({ root }) =>
  parseUpstreams({
    listing: git({
      args: ['for-each-ref', UPSTREAM_FORMAT, BRANCH_PREFIX],
      cwd: root
    })
  })

// Every local branch whose tip is reachable from the default branch.
const readMerged = ({ defaultBranch, root }) =>
  parseBranchNames({
    listing: git({
      args: [
        'for-each-ref',
        `--merged=${defaultBranch.ref}`,
        '--format=%(refname)',
        BRANCH_PREFIX
      ],
      cwd: root
    })
  })

// What an ignored entry under `.atl/` holds on disk, for isSkillRegistry:
// the children of `.atl/` when the entry is the directory itself, else the
// one path it names, each by name and whether it is a regular file, which a
// link is not.
const agentToolingItems = ({ entry, worktree }) => {
  const name = entry.slice(AGENT_TOOLING_DIR.length)
  const path = join(worktree.path, entry)
  if (name === '') {
    return readdirSync(path, { withFileTypes: true }).map((child) => ({
      file: child.isFile(),
      name: child.name
    }))
  }
  return [{ file: lstatSync(path).isFile(), name }]
}

// The worktree's `git status`: whether anything is modified or untracked,
// and each ignored path nothing writes again, an `.atl/` that holds only
// the skill registry left out. A read that fails throws.
const readStatus = ({ worktree }) => {
  const { dirty, unrebuilt } = statusOf({
    porcelain: git({
      args: [
        '--no-optional-locks',
        'status',
        '--porcelain',
        '-z',
        '--ignored=matching',
        '--untracked-files=all'
      ],
      cwd: worktree.path
    })
  })
  return {
    dirty,
    unrebuilt: unrebuilt.filter(
      (entry) =>
        !entry.startsWith(AGENT_TOOLING_DIR) ||
        !isSkillRegistry({ items: agentToolingItems({ entry, worktree }) })
    )
  }
}

const readHidden = ({ worktree }) =>
  hiddenOf({
    listing: git({
      args: ['ls-files', '-v', '-z'],
      cwd: worktree.path,
      trim: false
    })
  })

// The reason a worktree is kept, or null when it is removed, with the tip
// its branch was judged at. Only a worktree that passes every other check
// has `git status` and `git ls-files` run inside it.
const decide = ({
  current,
  defaultBranch,
  isMain,
  merged,
  registered,
  upstreams,
  worktree
}) => {
  const upstream = upstreams.get(worktree.branch)
  const judged = { ...worktree, sha: upstream?.sha }
  const structural = structuralReason({
    current,
    defaultBranch,
    isMain,
    registered,
    upstream,
    worktree
  })
  if (structural === REASON.LOCKED) {
    return { ...judged, detail: worktree.lock.reason, kept: structural }
  }
  if (structural) return { ...judged, kept: structural }
  if (!merged.has(worktree.branch)) {
    return { ...judged, kept: REASON.NOT_IN_DEFAULT }
  }
  return contentReason({ worktree: judged })
}

// What `git status` and `git ls-files` read inside a worktree: the reason
// it is kept, a modified or untracked file, a tracked file `git status`
// cannot see or an ignored file nothing writes again, or `kept: null`. A
// read git fails keeps it. Both the decision and the check just before the
// removal run it.
const contentReason = ({ worktree }) => {
  try {
    const { dirty, unrebuilt } = readStatus({ worktree })
    if (dirty) return { ...worktree, kept: REASON.DIRTY }
    const hidden = readHidden({ worktree })
    if (hidden.length > 0) {
      return {
        ...worktree,
        detail: listDetail({ entries: hidden }),
        kept: REASON.HIDDEN
      }
    }
    if (unrebuilt.length > 0) {
      return {
        ...worktree,
        detail: listDetail({ entries: unrebuilt }),
        kept: REASON.IGNORED
      }
    }
    return { ...worktree, kept: null }
  } catch (error) {
    return { ...worktree, detail: error.message, kept: REASON.UNREADABLE }
  }
}

// A leftover delete is tried LEFTOVER_TRIES times, waiting LEFTOVER_WAIT_MS
// times the tries made so far between two of them. Node's own `maxRetries`
// does not retry the EPERM a directory a process runs in throws on Windows.
const LEFTOVER_TRIES = 4
const LEFTOVER_WAIT_MS = 250

const pause = ({ ms }) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(INT32_BYTES)), 0, 0, ms)

// A path in forward slashes, its case kept.
const forwardPath = ({ path }) => resolve(path).replaceAll('\\', '/')

// A directory `git worktree remove` left on disk, removed through
// `removePath` and tried again, with `wait` between two tries, while it
// stays. `removePath` removes a junction or a symbolic link as the link
// itself, a broken one included, and never enters its target, so the pnpm
// store it points into is kept; a directory that went after it was seen is
// gone, as asked. Undefined once the path is gone; otherwise the residue: the
// path, and the error of the last try. `fs` and `wait` are injected by tests.
export const removeLeftover = ({ fs, path, tried = 0, wait = pause }) => {
  try {
    removePath({ fs, path })
    return undefined
  } catch (error) {
    if (tried + 1 >= LEFTOVER_TRIES) {
      return `${forwardPath({ path })}: ${error.message}`
    }
    wait({ ms: LEFTOVER_WAIT_MS * (tried + 1) })
    return removeLeftover({ fs, path, tried: tried + 1, wait })
  }
}

// The time of the commit each of `heads` names, in milliseconds, by commit;
// a commit git cannot read is left out, and so is every commit when there is
// no head or git cannot run the log.
const readCommitTimes = ({ heads, root }) => {
  if (heads.length === 0) return new Map()
  try {
    return new Map(
      git({
        args: [
          'log',
          '--no-walk=unsorted',
          '--ignore-missing',
          '--format=%H%x09%ct',
          ...heads
        ],
        cwd: root
      })
        .split(/\r?\n/u)
        .filter(Boolean)
        .map((line) => {
          const [sha, seconds] = line.split('\t')
          return [sha, Number(seconds) * MS_PER_SECOND]
        })
    )
  } catch {
    return new Map()
  }
}

// Every registered worktree path of the repository `root` belongs to, in one
// spelling.
const readRegistered = ({ root }) =>
  new Set(listWorktrees({ root }).map(({ path }) => samePath({ path })))

// Whether git still lists `worktree` as registered; a list git cannot read
// counts as registered.
const isRegistered = ({ listRegistered, root, worktree }) => {
  try {
    return listRegistered({ root }).has(samePath({ path: worktree.path }))
  } catch {
    return true
  }
}

// Removes one worktree, the directory Windows may leave behind, and its
// branch. Git refuses a worktree holding a modified or untracked file and
// deletes an ignored one, with untracked files shown whatever the
// repository's status configuration; a refusal that leaves the worktree
// registered is kept with git's message. A delete that stops partway, at a
// file another process holds on Windows, fails the command after git has
// deleted the `.git` file and the registration: that worktree counts as
// removed, and what git left is removed as a leftover, tried again while it
// stays. A directory that stays is reported on the removal, by its path. The
// branch goes only while its tip is still `worktree.sha`, the commit it was
// judged at, and its configuration with it, as `git branch -D` would; a
// branch that moved since keeps the commits it gained. A directory that stays
// is recorded (`recordLeftover`) so a later run finishes it, and a record that
// cannot be written is said through `note`. `fs`, `wait` reach
// `removeLeftover`; `listRegistered` reads the registered worktrees.
export const removeWorktree = ({
  announce = nothing,
  fs,
  listRegistered = readRegistered,
  note = nothing,
  root,
  wait,
  worktree
}) => {
  announce({ line: removingLine({ worktree }) })
  try {
    git({
      args: [
        '-c',
        'status.showUntrackedFiles=all',
        'worktree',
        'remove',
        worktree.path
      ],
      cwd: root
    })
  } catch (error) {
    if (isRegistered({ listRegistered, root, worktree })) {
      return {
        ...worktree,
        detail: error.message,
        kept: REASON.REMOVE_FAILED
      }
    }
  }
  const leftover = removeLeftover({ fs, path: worktree.path, wait })
  if (leftover) recordLeftover({ note, root, worktree })
  const branchKept = deleteBranch({ root, worktree })
  return branchKept
    ? { ...worktree, detail: branchKept, kept: null, leftover }
    : { ...worktree, kept: null, leftover }
}

// The leftover record file of the repository at `root`.
const leftoversPathOf = ({ root }) =>
  join(commonDirOf({ root }), LEFTOVERS_NAME)

// The records of the leftover record file at `path` ({ records }), none
// when it does not exist, or why it cannot be read ({ problem }).
const readLeftovers = ({ path }) => {
  if (!existsSync(path)) return { records: [] }
  try {
    return parseLeftovers({ text: readFileSync(path, 'utf8') })
  } catch (error) {
    return { problem: error.message }
  }
}

const writeLeftovers = ({ path, records }) =>
  writeFileSync(path, `${JSON.stringify(records, null, 2)}\n`)

// Appends to the leftover record file the folder of `worktree`, which its
// removal left on disk: its real path, the branch and the tip it was judged
// at, and the time. A file that cannot be read is left as it is, and a record
// that cannot be written is said through `note`; neither fails the removal.
const recordLeftover = ({ note, root, worktree }) => {
  const folder = forwardPath({
    path: realOf({ path: worktree.path }) ?? worktree.path
  })
  const path = forwardPath({ path: leftoversPathOf({ root }) })
  try {
    const read = readLeftovers({ path })
    if (read.problem) throw new Error(read.problem)
    writeLeftovers({
      path,
      records: [
        ...read.records,
        {
          branch: worktree.branch,
          path: folder,
          sha: worktree.sha,
          time: new Date().toISOString()
        }
      ]
    })
  } catch (error) {
    note({ line: leftoversWriteLine({ error: error.message, folder, path }) })
  }
}

// Drops from the leftover record file at `path` every record whose folder is
// gone, a folder this run finished included, rewriting it only when one goes.
// A file that cannot be read is left as it is (the run said so when it read
// it), and one that cannot be written is said through `note`.
const dropGoneLeftovers = ({ note, path }) => {
  const read = readLeftovers({ path })
  if (read.problem) return
  const records = read.records.filter((record) => existsSync(record.path))
  if (records.length === read.records.length) return
  try {
    writeLeftovers({ path, records })
  } catch (error) {
    note({ line: leftoversWriteLine({ error: error.message, path }) })
  }
}

// Deletes `worktree.branch` only while its tip is still `worktree.sha`, and
// its configuration with it, as `git branch -D` would. Undefined once it is
// gone; otherwise the message git gave for keeping it.
const deleteBranch = ({ root, worktree }) => {
  try {
    git({
      args: [
        'update-ref',
        '-d',
        `${BRANCH_PREFIX}${worktree.branch}`,
        String(worktree.sha)
      ],
      cwd: root
    })
  } catch (error) {
    return error.message
  }
  try {
    git({
      args: ['config', '--remove-section', `branch.${worktree.branch}`],
      cwd: root
    })
  } catch {
    // A branch with no configuration has no section to remove.
  }
  return undefined
}

const FOLDER_STAYS = 'its folder is not gone yet'

// `path` as the disk names it, links resolved, or null when it cannot be
// read. Git records a worktree by its real path, so an orphan folder reached
// through a junction or a symbolic link is compared by its real path too.
const realOf = ({ path }) => {
  try {
    return realpathSync.native(path)
  } catch {
    return null
  }
}

// The most entries `walkOrphan` reads in one folder before it gives up.
const MAX_ENTRIES = 500_000

// One walk of the folder at `path`, links never followed: whether it holds a
// `.git`, a file or a folder, at any depth (`git`); the newest modification
// time of the folder and of every entry inside it, in milliseconds
// (`newest`); and every entry that is no folder, or is an empty one (`files`,
// each by its path below the folder, an empty folder ending in `/`, and
// whether it is a regular file), with the children of `.atl/` (`atl`). Null
// when a folder or an entry cannot be read, or the folder holds more than
// `limit` entries, so that a folder it could not look through is kept. A walk
// that meets a `.git` ends there with `git` true.
export const walkOrphan = ({ limit = MAX_ENTRIES, path }) => {
  const found = { atl: [], files: [], git: false, newest: 0 }
  const pending = [{ directory: path, relative: '' }]
  const walked = { seen: 0 }
  try {
    found.newest = lstatSync(path).mtimeMs
  } catch {
    return null
  }
  while (pending.length > 0) {
    const { directory, relative } = pending.pop()
    const entries = (() => {
      try {
        return readdirSync(directory, { withFileTypes: true })
      } catch {
        return null
      }
    })()
    if (entries === null) return null
    if (entries.length === 0 && relative !== '') {
      found.files.push({ path: `${relative}/`, regular: false })
    }
    for (const entry of entries) {
      walked.seen += 1
      if (walked.seen > limit) return null
      if (entry.name === '.git') return { ...found, git: true }
      const child = join(directory, entry.name)
      const below = relative === '' ? entry.name : `${relative}/${entry.name}`
      try {
        found.newest = Math.max(found.newest, lstatSync(child).mtimeMs)
      } catch {
        return null
      }
      if (relative === AGENT_TOOLING_DIR.replace(/\/$/u, '')) {
        found.atl.push({ file: entry.isFile(), name: entry.name })
      }
      if (entry.isDirectory()) {
        pending.push({ directory: child, relative: below })
      } else {
        found.files.push({ path: below, regular: entry.isFile() })
      }
    }
  }
  return found
}

// The hex length of an object id in a repository that hashes with SHA-256;
// every other one hashes with SHA-1.
const SHA256_HEX_LENGTH = 64
const CRLF = '\r\n'
const LF = '\n'
// The encoding that maps each byte to one character and back unchanged.
const BYTES = 'latin1'

// git's id of `bytes` stored as a blob, in the hash of the object id
// `object` it is compared with.
const blobId = ({ bytes, object }) =>
  createHash(object.length === SHA256_HEX_LENGTH ? 'sha256' : 'sha1')
    .update(`blob ${bytes.length}\0`)
    .update(bytes)
    .digest('hex')

// Whether `bytes` are the blob `object`, as they are or with each CRLF read
// as LF, the line endings a checkout that converts them writes.
const sameBlob = ({ bytes, object }) => {
  if (blobId({ bytes, object }) === object) return true
  const text = bytes.toString(BYTES)
  if (!text.includes(CRLF)) return false
  const stored = Buffer.from(text.replaceAll(CRLF, LF), BYTES)
  return blobId({ bytes: stored, object }) === object
}

// The object id of each file the commit `sha` holds, by its path, from one
// `git ls-tree` in `root`.
const tipBlobs = ({ root, sha }) =>
  new Map(
    git({
      args: ['ls-tree', '-r', '-z', '--full-tree', sha],
      cwd: root,
      trim: false
    })
      .split('\0')
      .filter(Boolean)
      .map((entry) => {
        const tab = entry.indexOf('\t')
        return [entry.slice(tab + 1), entry.slice(0, tab).split(' ').at(-1)]
      })
  )

// The paths of `files`, files of the orphan folder at `folder` that are no
// output (`notRebuilt`), that nothing writes again: one that is no regular
// file, a link included, one at a path the tip `sha` does not hold, and one
// whose bytes are not the tip's blob at that path (`sameBlob`). Null when git
// cannot list the tip or a file cannot be read.
const foreignFiles = ({ files, folder, root, sha }) => {
  if (files.length === 0) return []
  try {
    const tip = tipBlobs({ root, sha })
    return files
      .filter(({ path, regular }) => {
        const object = tip.get(path)
        if (!regular || object === undefined) return true
        return !sameBlob({ bytes: readFileSync(join(folder, path)), object })
      })
      .map(({ path }) => path)
  } catch {
    return null
  }
}

// Each of `paths` by its real path; one that cannot be read, a registered
// worktree whose folder is gone, stays as git printed it.
const realPaths = ({ paths }) =>
  paths.map((path) => realOf({ path }) ?? path)

// Why an orphan folder is kept at its delete (`{ kept, detail }`), from the
// registered worktrees read again then (`listRegistered`) and a second walk:
// git cannot read the list or the folder cannot be read; a registered
// worktree sits inside the folder; the folder became a worktree, registered at
// its own path, or holds a `.git` at any depth, as `git worktree add` into
// an empty folder makes it; or it holds a file nothing writes again
// (`foreignFiles`, against the tip it was judged at). Null for none.
const recheckOrphan = ({ listRegistered, orphan, root }) => {
  const registered = (() => {
    try {
      return [...listRegistered({ root })]
    } catch {
      return null
    }
  })()
  const folder = realOf({ path: orphan.path })
  if (registered === null || folder === null) {
    return { kept: REASON.UNREADABLE }
  }
  const reals = realPaths({ paths: registered })
  if (holdsRegistered({ path: folder, registered: reals })) {
    return { kept: REASON.HOLDS_WORKTREE }
  }
  const own = samePath({ path: folder })
  if (reals.some((other) => samePath({ path: other }) === own)) {
    return { kept: REASON.ORPHAN_BECAME_WORKTREE }
  }
  const walked = walkOrphan({ path: folder })
  if (walked === null) return { kept: REASON.UNREADABLE }
  if (walked.git) return { kept: REASON.ORPHAN_BECAME_WORKTREE }
  const held = foreignFiles({
    files: notRebuilt({ atl: walked.atl, files: walked.files }),
    folder,
    root,
    sha: orphan.sha
  })
  if (held === null) return { kept: REASON.UNREADABLE }
  return held.length > 0
    ? { detail: heldDetail({ paths: held }), kept: REASON.ORPHAN_HOLDS_FILES }
    : null
}

// Finishes one orphan folder after `announce` received its `removingLine`: a
// folder `recheckOrphan` keeps is kept with nothing deleted; otherwise the
// folder is removed as a leftover (`removeLeftover`, with `fs` and `wait`),
// then its branch, only once the folder is gone, at the tip it was judged at;
// a recorded folder's branch went with its worktree, so none is deleted. A
// folder that stays is named on the removal, its branch kept.
export const finishOrphan = ({
  announce = nothing,
  fs,
  listRegistered = readRegistered,
  orphan,
  root,
  wait
}) => {
  const kept = recheckOrphan({ listRegistered, orphan, root })
  if (kept) return { ...orphan, ...kept }
  announce({ line: removingLine({ worktree: orphan }) })
  const leftover = removeLeftover({ fs, path: orphan.path, wait })
  if (leftover) {
    return { ...orphan, detail: FOLDER_STAYS, kept: null, leftover }
  }
  const branchKept = orphan.recorded
    ? undefined
    : deleteBranch({ root, worktree: orphan })
  return branchKept
    ? { ...orphan, detail: branchKept, kept: null }
    : { ...orphan, kept: null }
}

// A worktree judged removable, read again just before it goes, since the
// pruner works through the others between its decision and this removal:
// one that gained a change in the meantime, an ignored file nothing writes
// again included, is kept with that reason, and the rest is removed as
// `removeWorktree` removes it.
export const removeIfStillClean = ({ announce, note, root, worktree }) => {
  const again = contentReason({ worktree })
  return again.kept
    ? again
    : removeWorktree({ announce, note, root, worktree })
}

// Every tracked path with a local change in `root`, staged or not, a
// line-ending-only one included; untracked files are left to git.
const readLocalChanges = ({ root }) =>
  localChangesOf({
    porcelain: git({
      args: [
        '--no-optional-locks',
        'status',
        '--porcelain',
        '-z',
        '--untracked-files=no'
      ],
      cwd: root,
      trim: false
    })
  })

// Whether HEAD in `root` is an ancestor of `ref`, the one shape git can
// fast-forward. A failure other than "not an ancestor" throws.
const isAncestor = ({ ref, root }) => {
  try {
    git({ args: ['merge-base', '--is-ancestor', 'HEAD', ref], cwd: root })
    return true
  } catch (error) {
    if (error.status === NOT_ANCESTOR) return false
    throw error
  }
}

// A dry run of the two-tree checkout a fast-forward to `ref` makes (`git
// read-tree -m -u --dry-run`), which checks the untracked files it would
// overwrite or lose and writes no file, run against a copy of the main
// checkout's index in a scratch directory. `git merge --ff-only` refreshes
// the index's stat data before that check, so the copy is refreshed first
// (`git update-index -q --refresh`), and a file whose timestamp alone
// changed is not a refusal; neither the checkout's index nor its
// `index.lock` is touched. The scratch directory goes whatever happens; a
// refusal or a failure throws.
const dryCheckout = ({ ref, root }) => {
  const scratch = mkdtempSync(join(tmpdir(), INDEX_COPY_PREFIX))
  try {
    const copy = join(scratch, INDEX_FILE)
    copyFileSync(
      git({
        args: [
          'rev-parse',
          '--path-format=absolute',
          '--git-path',
          INDEX_FILE
        ],
        cwd: root
      }),
      copy
    )
    const env = { GIT_INDEX_FILE: copy }
    git({ args: ['update-index', '-q', '--refresh'], cwd: root, env })
    git({
      args: ['read-tree', '-m', '-u', '--dry-run', 'HEAD', ref],
      cwd: root,
      env
    })
  } finally {
    rmSync(scratch, { recursive: true })
  }
}

// Why git would refuse to fast-forward the main checkout to `ref`, read
// without moving it, or undefined when it would go ahead: DIVERGED when
// HEAD is not an ancestor of `ref`, else what the dry checkout refuses, in
// git's words.
const predictedRefusal = ({ ref, root }) => {
  if (!isAncestor({ ref, root })) return DIVERGED
  try {
    dryCheckout({ ref, root })
    return undefined
  } catch (error) {
    return refusalOf({ error })
  }
}

// `git diff --quiet` exits 1 when the files it compares differ.
const DIFFERS = 1

// Whether the lockfile differs between HEAD in `root` and `ref`, the commit
// a fast-forward moves it to.
const lockfileChanges = ({ ref, root }) =>
  git({
    args: ['diff', '--name-only', 'HEAD', ref, '--', LOCKFILE],
    cwd: root
  }) !== ''

// Whether the install left the lockfile of `root` other than HEAD holds
// (`git diff --quiet -- pnpm-lock.yaml`). A diff git cannot run reads as
// no rewrite: the install never fails the run.
const lockfileRewritten = ({ root }) => {
  try {
    git({ args: ['diff', '--quiet', '--', LOCKFILE], cwd: root })
    return false
  } catch (error) {
    return error.status === DIFFERS
  }
}

// `pnpm install` in `root`, stopped after `seconds` with every process it
// started: `installed`, or `failed` with why, and `rewrote` when it left
// the lockfile changed. It never throws: a failed install never fails the
// run.
const installIn = async ({ root, seconds }) => {
  const { args, command } = installCommandOf({
    comspec: process.env.ComSpec,
    platform: process.platform
  })
  const run = await runBounded({
    args,
    command,
    cwd: root,
    env: gitEnv(),
    timeoutMs: Math.ceil(seconds * MS_PER_SECOND)
  })
  return {
    ...installOutcomeOf({ run, seconds }),
    rewrote: lockfileRewritten({ root })
  }
}

// The install a fast-forward that changed the lockfile makes: run after a
// real one, `would` for a dry run that predicts one, and none otherwise.
// Its bound is read from `env` only then; a bound that is not a positive
// number is a failed install that never ran, which fails nothing else.
const installAfter = async ({ dryRun, env, main, root }) => {
  if (!main.lockChanged) return undefined
  if (dryRun ? main.detail !== undefined : !main.moved) return undefined
  const bound = (() => {
    try {
      return { seconds: installSecondsFrom({ env }) }
    } catch (error) {
      return { error }
    }
  })()
  if ('error' in bound) {
    const verb = dryRun ? 'would not run' : 'was not run'
    return { state: 'failed', why: `${verb}: ${bound.error.message}` }
  }
  const { seconds } = bound
  return dryRun ? { state: 'would' } : installIn({ root, seconds })
}

// The main checkout brought to the default branch when it sits on it, by a
// fast-forward. Any tracked local change blocks it before git is asked, a
// dry run included, and git refuses whatever else would be lost, a local
// commit or an untracked file it would overwrite; a dry run predicts that
// refusal without moving anything. A main checkout on another branch is not
// moved, and one already at the default branch reads `behind: 0`.
const forwardMain = ({ defaultBranch, dryRun, root, worktree }) => {
  const at = { path: worktree.path, ref: defaultBranch.ref }
  if (worktree.branch !== defaultBranch.branch) {
    return {
      ...at,
      branch: worktree.branch,
      moved: false,
      wanted: defaultBranch.branch
    }
  }
  const behind = Number(
    git({
      args: ['rev-list', '--count', `HEAD..${defaultBranch.ref}`],
      cwd: root
    })
  )
  if (behind === 0) return { ...at, behind, moved: false }
  const changed = readLocalChanges({ root })
  if (changed.length > 0) {
    return {
      ...at,
      behind,
      detail: `${LOCAL_CHANGES}: ${listDetail({ entries: changed })}`,
      moved: false
    }
  }
  const lockChanged = lockfileChanges({ ref: defaultBranch.ref, root })
  if (dryRun) {
    const refusal = predictedRefusal({ ref: defaultBranch.ref, root })
    return refusal === undefined
      ? { ...at, behind, lockChanged, moved: false }
      : { ...at, behind, detail: refusal, moved: false }
  }
  try {
    git({
      args: ['merge', '--ff-only', '--quiet', defaultBranch.ref],
      cwd: root
    })
    return { ...at, behind, lockChanged, moved: true }
  } catch (error) {
    return { ...at, behind, detail: refusalOf({ error }), moved: false }
  }
}

// Every worktree of the repository `cwd` belongs to, each with the reason it
// is kept (`kept: null` for one removed), and what became of the main
// checkout, which is moved last, after every removal, with the install a
// fast-forward that changed the lockfile made (its bound read from `env`);
// or `timedOut` when the fetch outlasted `fetchSeconds`, before anything
// was judged. A fetch, a
// default branch or a list git cannot read throws before anything is
// removed; a step that fails after the decisions returns its `error` with
// the results gathered before it, every removal made included.
const pruneWorktrees = async ({
  announce,
  cwd,
  dryRun,
  env,
  fetchSeconds,
  finishOrphans,
  note = nothing
}) => {
  const current = samePath({
    path: git({ args: ['rev-parse', '--show-toplevel'], cwd })
  })
  const worktrees = listWorktrees({ root: current })
  const root = worktrees[0].path
  // A repository with no origin has no merged branch to read: nothing to do.
  const remotes = git({ args: ['remote'], cwd: root }).split(/\r?\n/u)
  if (!remotes.includes(REMOTE)) return { noRemote: true }
  const run = {
    announce,
    current,
    dryRun,
    env,
    fetchSeconds,
    finishOrphans,
    note,
    root,
    worktrees
  }
  if (dryRun) return pruneUnderLock(run)
  const path = lockPathOf({ root })
  const lock = takeLock({ path })
  if (!lock) return { busy: path, root }
  try {
    return await pruneUnderLock(run)
  } finally {
    lock.release()
  }
}

// The repository's common git directory, which every worktree of it shares.
const commonDirOf = ({ root }) =>
  resolve(root, git({ args: ['rev-parse', '--git-common-dir'], cwd: root }))

// The lock that serializes the real runs of one repository.
const lockPathOf = ({ root }) => join(commonDirOf({ root }), LOCK_NAME)

// The marker a `--finish-orphans` run writes once it leaves no orphan folder
// it set out to finish; while it exists, every run finishes orphan folders.
const markerPathOf = ({ root }) => join(commonDirOf({ root }), MARKER_NAME)

// Whether every orphan folder a run set out to finish is gone: none of
// `orphans` was finished with its folder left on disk.
export const orphansFinished = ({ orphans }) =>
  orphans.every(({ kept, leftover }) => kept || !leftover)

// The repository's worktree root, `<main checkout parent>/<main checkout
// name>-worktrees/`, beside the main checkout `main`.
const worktreeRootOf = ({ main }) =>
  join(dirname(resolve(main)), `${basename(resolve(main))}-worktrees`)

// Every directory directly under `worktreeRoot`, read by its real path, with
// no `.git` and no registration (`registrations`, real paths in one
// spelling), as a `git worktree remove` ended partway leaves one. A link is
// no such directory, and a root that does not exist or whose real path
// cannot be read holds none.
const readOrphanPaths = ({ registrations, worktreeRoot }) => {
  const real = existsSync(worktreeRoot) ? realOf({ path: worktreeRoot }) : null
  if (real === null) return []
  return readdirSync(real, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => join(real, dirent.name))
    .filter((path) => !existsSync(join(path, '.git')))
    .filter((path) => !registrations.has(samePath({ path })))
}

// The orphan folder at `path` whose real path cannot be read: kept, since a
// folder that cannot be placed against the registered worktrees is never
// deleted.
const unreadableOrphan = ({ path }) => ({
  branch: 'no branch',
  kept: REASON.UNREADABLE,
  orphan: true,
  path: forwardPath({ path })
})

// Every orphan folder under the worktree root, judged by `decideOrphan`, a
// folder one of `leftovers` records by that record; one it could finish is
// kept as waiting for a first manual run unless `finishing` is set.
const judgeOrphans = ({
  defaultBranch,
  finishing,
  leftovers,
  merged,
  registrations,
  root,
  upstreams,
  worktrees
}) => {
  const checkedOut = new Set(worktrees.map(({ branch }) => branch))
  const registered = realPaths({ paths: [...registrations] })
  const recordAt = new Map(
    leftovers.map((record) => [samePath({ path: record.path }), record])
  )
  return readOrphanPaths({
    registrations: new Set(registered.map((path) => samePath({ path }))),
    worktreeRoot: worktreeRootOf({ main: root })
  })
    .map((path) =>
      realOf({ path }) === null
        ? unreadableOrphan({ path })
        : decideOrphan({
            checkedOut,
            defaultBranch: defaultBranch.branch,
            foreign: ({ files, sha }) =>
              foreignFiles({ files, folder: path, root, sha }),
            inspect: () => walkOrphan({ path }),
            merged,
            now: Date.now(),
            path: forwardPath({ path }),
            recorded: recordAt.get(samePath({ path })),
            registered,
            upstreams
          })
    )
    .map((one) =>
      one.kept || finishing ? one : { ...one, kept: REASON.ORPHAN_MANUAL }
    )
}

// What `pruneWorktrees` does once a real run holds the lock, or at once for a
// dry run, from the fetch on.
const pruneUnderLock = async ({
  announce,
  current,
  dryRun,
  env,
  fetchSeconds,
  finishOrphans,
  note,
  root,
  worktrees
}) => {
  if (!(await fetchOrigin({ root, seconds: fetchSeconds })))
    return { timedOut: true }
  const defaultBranch = readDefaultBranch({ root })
  const upstreams = readUpstreams({ root })
  const merged = readMerged({ defaultBranch, root })

  const registered = worktrees.map(({ path }) => samePath({ path }))

  const commitTimes = readCommitTimes({
    heads: [...new Set(worktrees.map(({ head }) => head).filter(Boolean))],
    root
  })

  const decided = worktrees.map((worktree, at) => ({
    ...decide({
      current,
      defaultBranch,
      isMain: at === 0,
      merged,
      registered,
      upstreams,
      worktree
    }),
    committedAt: commitTimes.get(worktree.head)
  }))
  // Judged before any removal, as every other decision is.
  const marker = markerPathOf({ root })
  const leftoversPath = forwardPath({ path: leftoversPathOf({ root }) })
  const leftovers = readLeftovers({ path: leftoversPath })
  if (leftovers.problem) {
    note({
      line: leftoversUnreadableLine({
        path: leftoversPath,
        problem: leftovers.problem
      })
    })
  }
  const orphans = judgeOrphans({
    defaultBranch,
    finishing: finishOrphans || existsSync(marker),
    leftovers: leftovers.records ?? [],
    merged,
    registrations: readRegistered({ root }),
    root,
    upstreams,
    worktrees
  })
  // Each result is kept as it comes, so a step that fails after a removal,
  // the main checkout's included, returns with what was removed before it.
  const results = []
  try {
    decided.forEach((one) =>
      results.push(
        dryRun || one.kept
          ? one
          : removeIfStillClean({ announce, note, root, worktree: one })
      )
    )
    if (dryRun) results.push(...orphans)
    if (!dryRun) git({ args: ['worktree', 'prune'], cwd: root })
    const main = forwardMain({
      defaultBranch,
      dryRun,
      root,
      worktree: worktrees[0]
    })
    const install = await installAfter({ dryRun, env, main, root })
    // Orphan folders last, after the fast-forward and the install, so a run
    // ended inside a long delete has moved the main checkout.
    if (dryRun) return { install, main, results }
    const finished = orphans.map((one) =>
      one.kept ? one : finishOrphan({ announce, orphan: one, root })
    )
    results.push(...finished)
    dropGoneLeftovers({ note, path: leftoversPath })
    if (!finishOrphans || !orphansFinished({ orphans: finished })) {
      return { install, main, results }
    }
    writeFileSync(marker, `${new Date().toISOString()}\n`)
    return { install, main, marker, results }
  } catch (error) {
    return { error, results }
  }
}

// The line a real run prints when another prune holds the lock.
const busyLine = ({ busy, root }) =>
  `${LABEL}: another prune of ${forwardPath({ path: root })} holds ` +
  `${forwardPath({ path: busy })}; this run removes nothing.`

// A read that fails before anything is removed prints the reason and exits
// 1, saying nothing was removed; a step that fails after a removal prints
// the report of what was done, then the reason and how many worktrees were
// removed before it, and exits 1. A fetch that outlasts its bound prints why
// it skipped and exits 0. A run a prune started, through the post-merge its
// fast-forward fires, does nothing and prints nothing.
const main = async () => {
  if (process.env[NESTED_RUN_VARIABLE]) return
  const progress = { started: false }
  // Each removal is printed as it starts, `--quiet` or not.
  const announce = ({ line }) => {
    progress.started = true
    console.log(line)
  }
  try {
    const { dryRun, finishOrphans, quiet } = optionsFrom({
      argv: process.argv
    })
    const fetchSeconds = fetchSecondsFrom({ env: process.env })
    const outcome = await pruneWorktrees({
      announce,
      cwd: process.cwd(),
      dryRun,
      env: process.env,
      fetchSeconds,
      finishOrphans,
      note: ({ line }) => console.log(line)
    })
    const lines = outcome.busy
      ? [busyLine(outcome)]
      : outcome.noRemote
      ? [NO_REMOTE_LINE]
      : outcome.timedOut
        ? skippedLines({ dryRun, seconds: fetchSeconds })
        : reportLines({
          dryRun,
          install: outcome.install,
          main: outcome.main,
          marker: outcome.marker,
          quiet,
          results: outcome.results
        })
    lines.forEach((line) => console.log(line))
    if (outcome.error) {
      console.error(
        failureLine({
          dryRun,
          message: outcome.error.message,
          results: outcome.results,
          started: progress.started
        })
      )
      process.exitCode = 1
    }
  } catch (error) {
    console.error(
      failureLine({ message: error.message, started: progress.started })
    )
    process.exitCode = 1
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(HERE, 'prune-worktrees.mjs')
) {
  await main()
}
