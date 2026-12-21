import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const LABEL = 'prune-worktrees'

export const REMOTE = 'origin'

export const BRANCH_PREFIX = 'refs/heads/'

export const REMOTES_PREFIX = 'refs/remotes/'

export const REMOTE_PREFIX = `${REMOTE}/`

export const GONE = '[gone]'

export const DETACHED_BRANCH = '(detached)'

export const CLAUDE_APP_DIR = '/.claude/worktrees/'

export const FIELD_SEPARATOR = '\t'

export const IGNORED_PREFIX = '!! '

export const HINT_PREFIX = 'hint:'

// A porcelain status entry: two status letters and a space before the path;
// a rename or a copy is followed by an entry holding its source.
export const STATUS_COLUMNS = 3

export const RENAMED = /^(?:[RC].|.[RC]) /u

// `git ls-files -v`: a lower-case tag marks a file assume-unchanged, and
// `S` marks it skip-worktree.
export const HIDDEN_TAG = /^(?:[a-z]|S) /u

export const OPTION = {
  DRY_RUN: '--dry-run',
  FINISH_ORPHANS: '--finish-orphans',
  QUIET: '--quiet'
}

// Set on every git the command runs. The fast-forward of the main checkout
// fires that checkout's post-merge, which starts the command again from
// there; that run would no longer see the worktree the first one protects as
// its own.
export const NESTED_RUN_VARIABLE = 'PRUNE_WORKTREES_RUNNING'

// The bound, in seconds, on the `git fetch --prune origin` a run starts
// with: a stalled remote would otherwise hold the merge or the pull whose
// post-merge started it.
export const FETCH_SECONDS_VARIABLE = 'PRUNE_WORKTREES_FETCH_SECONDS'

export const FETCH_SECONDS = 30

// The bound, in seconds, on the `pnpm install` a fast-forward that changed
// the lockfile runs: an install that hangs would otherwise hold the merge.
export const INSTALL_SECONDS_VARIABLE = 'PRUNE_WORKTREES_INSTALL_SECONDS'

export const INSTALL_SECONDS = 120

// The lockfile whose change, in a fast-forward, makes the run install; the
// install it runs, a plain `pnpm install` that may resolve again and so
// rewrite the lockfile (the owner, 2026-11-25, translated from Spanish:
// "Change to pnpm i"); and the command a person runs when it fails.
export const LOCKFILE = 'pnpm-lock.yaml'

export const INSTALL_ARGS = ['install']

export const NOT_COVERED =
  'a dry run still runs git fetch --prune origin, which it needs to read ' +
  'a [gone] upstream; on Windows, a worktree another process holds as its ' +
  'current directory is emptied and unregistered while its directory ' +
  'stays; the prune runs in the foreground, so the merge that started it ' +
  `waits for it, for its fetch up to ${FETCH_SECONDS_VARIABLE} ` +
  `(${FETCH_SECONDS} s unless set); on Windows a fetch stopped at that ` +
  "bound ends with every process it started, but without git's own " +
  'cleanup, so a lock file of git may stay behind; and an ignored file ' +
  'written in the moment between the check just before a removal and ' +
  "git's own removal goes with the worktree"

export const LOCAL_CHANGES = 'it holds local changes'

// Why a dry run predicts that git would not fast-forward the main checkout:
// its HEAD is not an ancestor of the default branch.
export const DIVERGED =
  'it holds commits the default branch does not, so git would not ' +
  'fast-forward it'

// Ignored paths that an install, a build, a typecheck, a test run or the
// next session writes again: a directory of the first names at any depth;
// one of the second names at the root or at a workspace root
// (`apps/<name>/`, `packages/<name>/`); a path under one of the prefixes; a
// file of these names. An env file is none of them: nothing writes it
// again, so a worktree that holds one is kept.
export const REBUILT_ANYWHERE = new Set(['node_modules'])

export const REBUILT_AT_ROOTS = new Set([
  '.codegraph',
  '.expo',
  '.next',
  '.nyc_output',
  '.turbo',
  'coverage',
  'dist',
  'dist-web',
  'out',
  'playwright-report',
  'test-results'
])

export const WORKSPACE_GROUPS = new Set(['apps', 'packages'])

export const WORKSPACE_ROOT_DEPTH = 2

// `.atl/` is not among them: besides the skill registry, which the
// skill-registry skill writes again (SKILL_REGISTRY_FILES), it holds
// machine-local agent tooling, personal skills included, that nothing does.
export const REBUILT_PREFIXES = ['.husky/_/']

export const REBUILT_FILE =
  /(?:^|\/)(?:next-env\.d\.ts|expo-env\.d\.ts|[^/]+\.tsbuildinfo)$/

export const LISTED_IGNORED = 3

export const REASON = {
  CLAUDE_APP: 'under .claude/worktrees/, which the Claude app manages',
  CURRENT: 'the worktree this command runs in',
  DETACHED: 'detached HEAD',
  DIRTY: 'uncommitted or untracked changes',
  HIDDEN:
    'git status cannot see a tracked file marked skip-worktree or assume-unchanged',
  HOLDS_WORKTREE: 'another registered worktree sits inside it',
  IGNORED: 'it holds ignored files nothing rebuilds',
  LOCKED: 'locked',
  MAIN: 'the main checkout',
  NO_UPSTREAM: 'its branch has no upstream',
  NOT_IN_DEFAULT: 'its HEAD is not in the default branch',
  ORPHAN_AMBIGUOUS: 'several local branches end in its name',
  ORPHAN_BECAME_WORKTREE: 'it became a worktree after it was judged',
  ORPHAN_CHECKED_OUT: 'its branch is checked out in a registered worktree',
  ORPHAN_DEFAULT_BRANCH: 'its branch is the default branch, which is never deleted',
  ORPHAN_HOLDS_FILES: 'it holds files nothing writes again',
  ORPHAN_HOLDS_GIT: 'it holds a git repository or worktree',
  ORPHAN_MANUAL: `orphan folders wait for a first manual run with ${OPTION.FINISH_ORPHANS}`,
  ORPHAN_NOT_MERGED: 'its branch is not in the default branch',
  ORPHAN_NO_BRANCH: 'no local branch ends in its name',
  ORPHAN_YOUNG:
    'something in it was written in the last 10 minutes, as a worktree being added is',
  REMOVE_FAILED: 'git could not remove it',
  TRACKS_DEFAULT: 'its branch tracks the default branch',
  UNREADABLE: 'git could not read it',
  UPSTREAM_PRESENT: 'its upstream branch still exists'
}

// The format `parseUpstreams` reads from `git for-each-ref`.
export const UPSTREAM_FORMAT =
  '--format=%(refname)%09%(objectname)%09%(upstream)%09%(upstream:track)'

// The directory of machine-local agent tooling at a worktree's root, and the
// two files of it the skill-registry skill writes again.
export const AGENT_TOOLING_DIR = '.atl/'

export const SKILL_REGISTRY_FILES = new Set([
  '.skill-registry.cache.json',
  'skill-registry.md'
])

export const ORPHAN = 'orphan folder'

// What the install after a fast-forward leaves out, added to a dry run's
// last line only when it would install, so every other run prints what it
// printed before the install existed.
export const INSTALL_NOT_COVERED =
  `the install runs in the foreground too, up to ${INSTALL_SECONDS_VARIABLE} ` +
  `(${INSTALL_SECONDS} s unless set), only after a fast-forward this run ` +
  `made, never after a merge or a pull that changed ${LOCKFILE} itself, and ` +
  'an install that fails or is stopped leaves node_modules as pnpm left it'

export const DAY_MS = 86_400_000

export const AGE_WIDTH = 4

// The reasons whose worktree the age lines leave out.
export const UNAGED = new Set([REASON.CURRENT, REASON.MAIN])

// `git worktree add` writes the folder before its registration, so a folder
// written this recently may be a worktree still being added.
export const ORPHAN_GRACE_MS = 600_000

export const NO_BRANCH = 'no branch'

export const SEVERAL_BRANCHES = 'several branches'

// How many of the files nothing writes again an orphan folder's line names.
export const ORPHAN_LISTED_FILES = 5

// The record, in the repository's common git directory, of the folders a
// removal left on disk: a list of { branch, path, sha, time }, each a string
// that is not empty, `path` the folder's real path in forward slashes.
export const LEFTOVERS_NAME = 'prune-leftovers.json'

export const LEFTOVER_FIELDS = ['branch', 'path', 'sha', 'time']

export const NOT_LEFTOVERS =
  'it is not a list of records with a branch, a path, a sha and a time'

export const HERE = dirname(fileURLToPath(import.meta.url))

export const REMOTE_HEAD = `refs/remotes/${REMOTE}/HEAD`

export const LOCK_NAME = 'prune-worktrees.lock'

export const MARKER_NAME = 'prune-finish-orphans.enabled'

export const NO_REMOTE_LINE = `prune-worktrees: no ${REMOTE} remote, so nothing to prune`

// 64 MiB of git output.
export const GIT_OUTPUT_BYTES = 67_108_864

export const INT32_BYTES = 4

export const MS_PER_SECOND = 1000

// `git merge-base --is-ancestor` exits 1 when the first commit is not an
// ancestor of the second; any other failure is an error.
export const NOT_ANCESTOR = 1

// The index a dry run copies, and the scratch directory that holds the copy.
export const INDEX_FILE = 'index'

export const INDEX_COPY_PREFIX = 'prune-worktrees-index-'

// A leftover delete is tried LEFTOVER_TRIES times, waiting LEFTOVER_WAIT_MS
// times the tries made so far between two of them. Node's own `maxRetries`
// does not retry the EPERM a directory a process runs in throws on Windows.
export const LEFTOVER_TRIES = 4

export const LEFTOVER_WAIT_MS = 250

export const FOLDER_STAYS = 'its folder is not gone yet'

// The most entries `walkOrphan` reads in one folder before it gives up.
export const MAX_ENTRIES = 500_000

// The hex length of an object id in a repository that hashes with SHA-256;
// every other one hashes with SHA-1.
export const SHA256_HEX_LENGTH = 64

export const CRLF = '\r\n'

export const LF = '\n'

// The encoding that maps each byte to one character and back unchanged.
export const BYTES = 'latin1'

// `git diff --quiet` exits 1 when the files it compares differ.
export const DIFFERS = 1
