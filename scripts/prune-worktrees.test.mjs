#!/usr/bin/env node
// ---------------------------------------------------------------------------
// prune-worktrees — the cases for the command that removes the worktree of a
// branch a pull request merged, then fast-forwards the main checkout.
//
// Every repository here is a throwaway under the OS temp directory, built by
// the test: a bare origin whose whole history one `git fast-import` writes,
// a clone of it on main, and one linked worktree per case. The command runs
// twice over the same repositories, `--dry-run` first, and each case reads
// what those two runs printed and left. The fixture's git commands start in
// gitFreeEnv(); the command itself runs with the GIT_DIR a post-merge hook
// in a linked worktree exports. Every clone compares line endings as bytes
// (`core.autocrlf=false`), whatever the machine's own setting, so a file
// that differs only in them is a local change. Nothing here runs detached:
// each scratch removal retries while Windows still holds a handle in it.
//
// Usage:
//   node --test scripts/prune-worktrees.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import {
  appendFileSync,
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { basename, delimiter, dirname, join, resolve } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { gitFreeEnv } from './git-free-env.mjs'
import { withHookGitDir } from './hook-git-dir.mjs'
import {
  decideOrphan,
  DIVERGED,
  FETCH_SECONDS_VARIABLE,
  failureLine,
  fetchSecondsFrom,
  INSTALL_SECONDS_VARIABLE,
  installSecondsFrom,
  LOCAL_CHANGES,
  NESTED_RUN_VARIABLE,
  NOT_COVERED,
  optionsFrom,
  parseLeftovers,
  REASON,
  reportLines
} from './prune-worktrees.detect.mjs'
import {
  fetchFailureOf,
  finishOrphan,
  orphansFinished,
  removeIfStillClean,
  removeLeftover,
  removeWorktree
} from './prune-worktrees.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(HERE, 'prune-worktrees.mjs')
const ROOT_PACKAGE = join(HERE, '..', 'package.json')
const POST_MERGE = join(HERE, '..', '.husky', 'post-merge')

const EXIT_OK = 0
const EXIT_FAILED = 1
const REMOVE_RETRIES = 10
const LOOPBACK = '127.0.0.1'
// How long a test waits for a command that a stalled remote could hold.
const STALL_GUARD_MS = 20_000
const MAIN = 'main'
const UNSAVED_FILE = 'unsaved-work.txt'
const LATE_FILE = 'late.txt'
const README = 'README.md'
const README_TEXT = 'README\n'
// A second tracked file of the main checkout, one no fast-forward touches.
const OTHER = 'b.txt'
const OTHER_TEXT = 'b\n'
const PUSHED_FILE = 'new.txt'
const LOCK_REASON = 'probe'
const HIDDEN_EDIT = 'local edit nobody committed\n'
// Ignored files an install, a build, a typecheck, a test run or the next
// session writes again.
const REBUILT_FILES = {
  '.husky/_/h': '\n',
  '.turbo/cache.json': '{}\n',
  'apps/mobile/.expo/settings.json': '{}\n',
  'apps/mobile/expo-env.d.ts': '\n',
  'apps/web/.next/BUILD_ID': '\n',
  'apps/web/coverage/lcov.info': '\n',
  'apps/web/next-env.d.ts': '\n',
  'apps/web/node_modules/pkg/index.js': '\n',
  'apps/web/tsconfig.tsbuildinfo': '{}\n',
  'node_modules/pkg/index.js': '\n',
  'packages/core/dist/index.js': '\n'
}
const PLAN_FILE = 'odd/tasks/plan.md'
// A note under a directory named as test output, away from any root, and a
// file that carries the name of one.
const NOTE_FILE = 'docs/coverage/notes.md'
const NAMED_FILE = 'coverage'
const ENV_FILE = '.env'
// Machine-local agent tooling the repository ignores: personal skills and
// notes nothing writes again.
const ATL_FILE = '.atl/my-notes.md'
// The two files of `.atl/` the skill-registry skill writes again, and a
// note beside them that nothing does.
const SKILL_REGISTRY = {
  '.atl/.skill-registry.cache.json': '{}\n',
  '.atl/skill-registry.md': '# Skill registry\n'
}
const ATL_NOTES = '.atl/notes.md'
const LATE_ENV = 'KEY=late\n'
// What the fixture repository ignores through `.git/info/exclude`.
const IGNORED_PATHS = [
  '.atl/',
  '.claude/worktrees/',
  '.expo/',
  '.husky/_/',
  '.next/',
  '.turbo/',
  'coverage/',
  'dist/',
  'node_modules/',
  'odd/',
  '.env',
  '*.tsbuildinfo',
  'expo-env.d.ts',
  'next-env.d.ts',
  NAMED_FILE,
  ''
]
const COMMITTER = 'probe <probe@example.invalid> 1700000000 +0000'
const IDENTITY = [
  '-c',
  'user.name=probe',
  '-c',
  'user.email=probe@example.invalid'
]
// Clones that read line endings as bytes, whatever the machine sets.
const BYTE_ENDINGS = ['-c', 'core.autocrlf=false']
// The record of the folders a removal left behind, in the common git
// directory.
const LEFTOVERS = 'prune-leftovers.json'

const scratchRoots = []

after(() =>
  scratchRoots.forEach((root) =>
    rmSync(root, {
      maxRetries: REMOVE_RETRIES,
      recursive: true
    })
  )
)

// The scratch root by its long name: a Windows TEMP may be an 8.3 short path
// (`C:\Users\RUNNER~1\…` on a CI runner), and git reports a worktree's long
// one, so a path built from the short name would match no line git prints.
const scratchRoot = ({ prefix }) => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), prefix)))
  scratchRoots.push(root)
  return root
}

const git = ({ args, cwd, input }) =>
  execFileSync('git', [...IDENTITY, ...args], {
    cwd,
    encoding: 'utf8',
    env: gitFreeEnv(),
    input,
    stdio: 'pipe'
  }).trim()

const forward = ({ path }) => path.replaceAll('\\', '/')

// Each case: the branch, where its worktree lives under the scratch root,
// whether main merged it, whether origin still holds it, whether its local
// branch tracks origin, the files written into it, and the reason it is
// kept (absent: it is removed). `ignored` writes the ignored files an
// install, a build and a typecheck write; `files` writes others, each path
// with its text; `untrackedFile` writes one the repository does not ignore;
// `hidesUntracked` sets `status.showUntrackedFiles=no` for that worktree
// alone; `crlf` rewrites its tracked file with CRLF endings and nothing
// else; `locked` runs `git worktree lock` on it.
const CASES = [
  { branch: 'feat/merged', dir: 'merged', ignored: true, merged: true },
  {
    branch: 'feat/ignored-doc',
    dir: 'ignored-doc',
    files: {
      [NAMED_FILE]: 'named\n',
      [NOTE_FILE]: 'note\n',
      [PLAN_FILE]: 'plan\n'
    },
    ignored: true,
    kept: REASON.IGNORED,
    merged: true
  },
  {
    branch: 'feat/env',
    dir: 'env',
    files: { [ENV_FILE]: 'KEY=local\n' },
    kept: REASON.IGNORED,
    merged: true
  },
  {
    branch: 'feat/atl',
    dir: 'atl',
    files: { [ATL_FILE]: 'personal\n' },
    kept: REASON.IGNORED,
    merged: true
  },
  {
    branch: 'feat/locked',
    dir: 'locked',
    kept: REASON.LOCKED,
    locked: true,
    merged: true
  },
  {
    branch: 'feat/dirty',
    dir: 'dirty',
    hidesUntracked: true,
    kept: REASON.DIRTY,
    merged: true,
    untrackedFile: 'notes.txt'
  },
  {
    branch: 'feat/line-endings',
    crlf: true,
    dir: 'line-endings',
    kept: REASON.DIRTY,
    merged: true
  },
  // A merged, clean worktree with another registered worktree inside it,
  // under a path the repository ignores, as `.claude/worktrees/` is ignored
  // where the Claude app writes it.
  {
    branch: 'feat/hidden',
    dir: 'wt-hidden',
    kept: REASON.HOLDS_WORKTREE,
    merged: true
  },
  {
    branch: 'feat/nest',
    dir: 'wt-hidden/.claude/worktrees/nest',
    kept: REASON.CLAUDE_APP,
    merged: true,
    untrackedFile: UNSAVED_FILE
  },
  {
    branch: 'feat/unmerged',
    dir: 'unmerged',
    kept: REASON.NOT_IN_DEFAULT
  },
  {
    branch: 'feat/upstream',
    dir: 'upstream',
    kept: REASON.UPSTREAM_PRESENT,
    merged: true,
    onOrigin: true
  },
  {
    branch: 'feat/no-upstream',
    dir: 'no-upstream',
    kept: REASON.NO_UPSTREAM,
    merged: true,
    onOrigin: true,
    untracked: true
  },
  {
    branch: 'feat/app',
    dir: 'main/.claude/worktrees/app',
    kept: REASON.CLAUDE_APP,
    merged: true
  },
  {
    branch: 'feat/current',
    dir: 'current',
    kept: REASON.CURRENT,
    merged: true
  }
]

// A fast-import data block. The line join supplies the newline after it;
// a second one would be the blank line that ends the commit.
const data = ({ text }) => `data ${Buffer.byteLength(text)}\n${text}`

const fileOf = ({ branch }) => `${branch.replaceAll('/', '-')}.txt`

const textOf = ({ branch }) => `${branch}\n`

// The whole origin history as one fast-import stream: main's first commit,
// one commit per case branch on top of it, and on main one merge commit per
// merged branch, under the subject a pull request's merge button writes.
const historyStream = () => {
  const root = [
    `commit refs/heads/${MAIN}`,
    'mark :1',
    `committer ${COMMITTER}`,
    data({ text: 'init' }),
    `M 100644 inline ${README}`,
    data({ text: README_TEXT })
  ]
  const branches = CASES.flatMap(({ branch }, at) => [
    `commit refs/heads/${branch}`,
    `mark :${at + 2}`,
    `committer ${COMMITTER}`,
    data({ text: `add ${fileOf({ branch })}` }),
    'from :1',
    `M 100644 inline ${fileOf({ branch })}`,
    data({ text: textOf({ branch }) })
  ])
  const merges = CASES.flatMap(({ branch, merged }, at) =>
    merged
      ? [
          `commit refs/heads/${MAIN}`,
          `committer ${COMMITTER}`,
          data({ text: `Merge pull request #${at} from owner/${branch}` }),
          `merge :${at + 2}`,
          `M 100644 inline ${fileOf({ branch })}`,
          data({ text: textOf({ branch }) })
        ]
      : []
  )
  return [...root, ...branches, ...merges, ''].join('\n')
}

// The scratch main checkout's post-merge hook, written the way husky's own
// stub runs `.husky/post-merge`: `sh -e` on the real file, so `git hook run`
// drives it through git's shell on every platform.
const installPostMerge = ({ main }) => {
  const hook = join(main, '.git', 'hooks', 'post-merge')
  writeFileSync(
    hook,
    `#!/usr/bin/env sh\nsh -e "${forward({ path: POST_MERGE })}" "$@"\n`,
    { mode: 0o755 }
  )
}

const runPostMerge = ({ cwd }) => {
  const run = spawnSync('git', ['hook', 'run', 'post-merge', '--', '0'], {
    cwd,
    encoding: 'utf8',
    env: gitFreeEnv()
  })
  return { output: `${run.stdout}${run.stderr}`, status: run.status }
}

const fixture = {}

before(() => {
  const scratch = scratchRoot({ prefix: 'prune-worktrees-' })
  const origin = join(scratch, 'origin.git')
  const main = join(scratch, 'main')
  git({
    args: ['init', '-q', '--bare', '-b', MAIN, origin],
    cwd: scratch
  })
  git({
    args: ['fast-import', '--quiet'],
    cwd: origin,
    input: historyStream()
  })
  git({
    args: ['clone', '-q', ...BYTE_ENDINGS, origin, main],
    cwd: scratch
  })
  appendFileSync(
    join(main, '.git', 'info', 'exclude'),
    IGNORED_PATHS.join('\n')
  )
  git({ args: ['config', 'core.repositoryformatversion', '1'], cwd: main })
  git({ args: ['config', 'extensions.worktreeConfig', 'true'], cwd: main })
  installPostMerge({ main })

  // An existing origin branch checked out by name becomes a local branch
  // tracking it; `--no-track` leaves it without an upstream.
  const paths = Object.fromEntries(
    CASES.map(
      ({
        branch,
        crlf,
        dir,
        files = {},
        hidesUntracked,
        ignored,
        locked,
        untracked,
        untrackedFile
      }) => {
        const path = join(scratch, dir)
        const track = untracked
          ? ['--no-track', '-b', branch, path, `origin/${branch}`]
          : [path, branch]
        git({ args: ['worktree', 'add', '-q', ...track], cwd: main })
        if (locked) {
          git({
            args: ['worktree', 'lock', '--reason', LOCK_REASON, path],
            cwd: main
          })
        }
        if (hidesUntracked) {
          git({
            args: [
              'config',
              '--worktree',
              'status.showUntrackedFiles',
              'no'
            ],
            cwd: path
          })
        }
        if (untrackedFile)
          writeFileSync(join(path, untrackedFile), 'draft\n')
        if (crlf) {
          writeFileSync(
            join(path, fileOf({ branch })),
            textOf({ branch }).replace('\n', '\r\n')
          )
        }
        const writes = {
          ...(ignored ? REBUILT_FILES : {}),
          ...files
        }
        Object.entries(writes).forEach(([file, text]) => {
          mkdirSync(dirname(join(path, file)), { recursive: true })
          writeFileSync(join(path, file), text)
        })
        return [branch, path]
      }
    )
  )
  const tracking = join(scratch, 'tracking')
  git({
    args: [
      'worktree',
      'add',
      '-q',
      '--track',
      '-b',
      'feat/tracking',
      tracking,
      `origin/${MAIN}`
    ],
    cwd: main
  })
  const detached = join(scratch, 'detached')
  git({
    args: ['worktree', 'add', '-q', '--detach', detached, MAIN],
    cwd: main
  })
  // A pull request's head branch is deleted on merge; `feat/unmerged`
  // lost its upstream without a merge.
  git({
    args: [
      'push',
      '-q',
      'origin',
      '--delete',
      ...CASES.filter(({ onOrigin }) => !onOrigin).map(
        ({ branch }) => branch
      )
    ],
    cwd: main
  })

  const current = paths['feat/current']
  // The variable git exports into a post-merge hook run in `current`.
  const env = {
    ...gitFreeEnv(),
    GIT_DIR: join(main, '.git', 'worktrees', 'current')
  }
  const dryRun = spawnSync(process.execPath, [SCRIPT, '--dry-run'], {
    cwd: current,
    encoding: 'utf8',
    env
  })
  const afterDryRun = {
    listed: git({ args: ['worktree', 'list', '--porcelain'], cwd: main }),
    mergedStays: existsSync(paths['feat/merged'])
  }
  const real = spawnSync(process.execPath, [SCRIPT], {
    cwd: current,
    encoding: 'utf8',
    env
  })
  const lineEndings = join(
    paths['feat/line-endings'],
    fileOf({ branch: 'feat/line-endings' })
  )
  const afterReal = {
    atlStays: existsSync(join(paths['feat/atl'], ATL_FILE)),
    branches: git({ args: ['branch', '--list'], cwd: main }),
    exists: Object.fromEntries(
      Object.entries({ ...paths, detached, tracking }).map(
        ([name, path]) => [name, existsSync(path)]
      )
    ),
    lineEndingBytes: readFileSync(lineEndings, 'utf8'),
    listed: git({ args: ['worktree', 'list', '--porcelain'], cwd: main }),
    namedStays: existsSync(join(paths['feat/ignored-doc'], NAMED_FILE)),
    noteStays: existsSync(join(paths['feat/ignored-doc'], NOTE_FILE)),
    planStays: existsSync(join(paths['feat/ignored-doc'], PLAN_FILE)),
    unsavedStays: existsSync(join(paths['feat/nest'], UNSAVED_FILE))
  }

  // The real post-merge hook, run by git from the main checkout: `current`
  // is no longer the worktree it runs in.
  const postMerge = runPostMerge({ cwd: main })
  const currentAfterPostMerge = existsSync(current)

  // A removal git itself refuses: a file written into the worktree after
  // the decision, as one written between the status read and the removal,
  // with the repository hiding untracked files from `git status`.
  const late = paths['feat/upstream']
  git({ args: ['config', 'status.showUntrackedFiles', 'no'], cwd: late })
  writeFileSync(join(late, LATE_FILE), 'late\n')
  const refused = removeWorktree({
    root: main,
    worktree: { branch: 'feat/upstream', path: late }
  })

  Object.assign(fixture, {
    afterDryRun,
    afterReal,
    current,
    currentAfterPostMerge,
    detached,
    dryRun,
    paths,
    postMerge,
    real,
    refused: {
      branches: git({ args: ['branch', '--list'], cwd: main }),
      lateStays: existsSync(join(late, LATE_FILE)),
      result: refused
    },
    tracking
  })
})

// A line stating the decision for one worktree: the verb, the path, the
// branch in parentheses and, for a kept one, the reason.
const DECISION_LINE =
  /^prune-worktrees: (?:would remove|removed|kept) .+ \([^)]+\)/

// The decision each output line states for one path, with the verb of a dry
// run and of a real one read as the same decision.
const decisions = ({ stdout }) =>
  stdout
    .split(/\r?\n/)
    .filter((line) => DECISION_LINE.test(line))
    .map((line) => line.replace('would remove', 'removed'))
    .sort()

const keptLine = ({ branch, path, reason }) =>
  `kept ${forward({ path })} (${branch}): ${reason}`

const lineFor = ({ branch }) =>
  fixture.real.stdout
    .split(/\r?\n/)
    .find((one) => one.includes(`(${branch})`))

test('a dry run exits 0 and names the worktree it would remove', () => {
  assert.equal(fixture.dryRun.status, EXIT_OK, fixture.dryRun.stderr)
  assert.ok(
    fixture.dryRun.stdout.includes(
      `would remove ${forward({ path: fixture.paths['feat/merged'] })}`
    ),
    fixture.dryRun.stdout
  )
})

test('a dry run removes no worktree, no directory and no branch', () => {
  assert.ok(fixture.afterDryRun.mergedStays)
  assert.ok(
    fixture.afterDryRun.listed.includes('refs/heads/feat/merged'),
    fixture.afterDryRun.listed
  )
})

test('a dry run states the decisions the real run carries out', () => {
  assert.deepEqual(
    decisions({ stdout: fixture.dryRun.stdout }),
    decisions({ stdout: fixture.real.stdout })
  )
})

test('a merged, clean worktree whose upstream is gone is removed', () => {
  assert.equal(fixture.real.status, EXIT_OK, fixture.real.stderr)
  const path = fixture.paths['feat/merged']
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.ok(!fixture.afterReal.listed.includes('refs/heads/feat/merged'))
  assert.ok(!fixture.afterReal.branches.includes('feat/merged'))
})

// The merged worktree holds each path of `REBUILT_FILES`, all ignored.
test('ignored files an install or a build writes do not keep it', () => {
  assert.ok(
    fixture.real.stdout.includes(
      `removed ${forward({ path: fixture.paths['feat/merged'] })} (feat/merged)`
    ),
    fixture.real.stdout
  )
})

// git's own removal deletes an ignored file without asking.
test('an ignored file nothing rebuilds keeps the worktree and stays', () => {
  assert.ok(fixture.afterReal.planStays, `${PLAN_FILE} was deleted`)
  assert.ok(fixture.afterReal.noteStays, `${NOTE_FILE} was deleted`)
  assert.ok(fixture.afterReal.namedStays, `${NAMED_FILE} was deleted`)
  const line = lineFor({ branch: 'feat/ignored-doc' })
  assert.ok(
    line?.includes(
      `${REASON.IGNORED}: ${NAMED_FILE}, docs/coverage/, odd/`
    ),
    line
  )
  assert.ok(!line.includes('node_modules'), line)
  assert.ok(!line.includes('apps/web/coverage'), line)
})

test('an env file keeps the worktree: nothing writes it again', () => {
  assert.ok(fixture.afterReal.exists['feat/env'])
  assert.ok(
    lineFor({ branch: 'feat/env' })?.includes(
      `${REASON.IGNORED}: ${ENV_FILE}`
    ),
    fixture.real.stdout
  )
})

// `.atl/` is machine-local agent tooling the repository ignores: personal
// skills and notes, which no install or session writes again.
test('a file under .atl/ keeps the worktree and stays', () => {
  assert.ok(fixture.afterReal.atlStays, `${ATL_FILE} was deleted`)
  assert.ok(
    lineFor({ branch: 'feat/atl' })?.includes(`${REASON.IGNORED}: .atl/`),
    fixture.real.stdout
  )
})

test('a locked worktree is kept with its lock reason, in the dry run as in the real one', () => {
  const kept = `${REASON.LOCKED}: ${LOCK_REASON}`
  const dryLine = fixture.dryRun.stdout
    .split(/\r?\n/u)
    .find((one) => one.includes('(feat/locked)'))
  assert.ok(dryLine?.includes(`kept `), dryLine)
  assert.ok(dryLine.endsWith(kept), dryLine)
  assert.ok(lineFor({ branch: 'feat/locked' })?.endsWith(kept))
})

test('a dry run names what it does not cover as its last line', () => {
  const last = fixture.dryRun.stdout.trim().split(/\r?\n/u).at(-1)
  assert.equal(last, `prune-worktrees: not covered: ${NOT_COVERED}`)
  assert.match(NOT_COVERED, /fetch --prune/u)
  assert.match(NOT_COVERED, /current directory/u)
  assert.match(NOT_COVERED, /foreground/u)
})

test('a file that differs only in its line endings is a local change and keeps the worktree', () => {
  assert.ok(fixture.afterReal.exists['feat/line-endings'])
  assert.equal(
    fixture.afterReal.lineEndingBytes,
    textOf({ branch: 'feat/line-endings' }).replace('\n', '\r\n')
  )
  assert.ok(
    fixture.real.stdout.includes(
      keptLine({
        branch: 'feat/line-endings',
        path: fixture.paths['feat/line-endings'],
        reason: REASON.DIRTY
      })
    ),
    fixture.real.stdout
  )
})

test('the work of a worktree nested inside a merged one survives', () => {
  assert.ok(fixture.afterReal.unsavedStays, `${UNSAVED_FILE} was deleted`)
  assert.ok(
    fixture.afterReal.listed.includes('refs/heads/feat/nest'),
    fixture.afterReal.listed
  )
})

test('status.showUntrackedFiles=no does not hide untracked work', () => {
  assert.ok(fixture.afterReal.exists['feat/dirty'])
  assert.ok(
    fixture.real.stdout.includes(
      keptLine({
        branch: 'feat/dirty',
        path: fixture.paths['feat/dirty'],
        reason: REASON.DIRTY
      })
    ),
    fixture.real.stdout
  )
})

test('a removal git refuses is kept with the message git gave', () => {
  const { result } = fixture.refused
  assert.equal(result.kept, REASON.REMOVE_FAILED)
  assert.match(result.detail, /untracked/)
  assert.ok(fixture.refused.lateStays, `${LATE_FILE} was deleted`)
  assert.ok(fixture.refused.branches.includes('feat/upstream'))
})

CASES.filter(({ kept }) => kept).forEach(({ branch, kept }) => {
  test(`${branch} is kept: ${kept}`, () => {
    const path = fixture.paths[branch]
    assert.ok(fixture.afterReal.exists[branch], `${path} was removed`)
    assert.ok(fixture.afterReal.branches.includes(branch))
    assert.ok(
      fixture.real.stdout.includes(
        keptLine({ branch, path, reason: kept })
      ),
      fixture.real.stdout
    )
  })
})

test('a worktree tracking the default branch itself is kept', () => {
  assert.ok(fixture.afterReal.exists.tracking)
  assert.ok(
    fixture.real.stdout.includes(
      keptLine({
        branch: 'feat/tracking',
        path: fixture.tracking,
        reason: REASON.TRACKS_DEFAULT
      })
    ),
    fixture.real.stdout
  )
})

test('a detached worktree is kept', () => {
  assert.ok(fixture.afterReal.exists.detached)
  assert.ok(
    fixture.real.stdout.includes(
      keptLine({
        branch: 'detached',
        path: fixture.detached,
        reason: REASON.DETACHED
      })
    ),
    fixture.real.stdout
  )
})

test('the main checkout is kept', () => {
  assert.ok(
    fixture.real.stdout.includes(`(${MAIN}): ${REASON.MAIN}`),
    fixture.real.stdout
  )
})

test('the summary line counts the removed and the kept by reason', () => {
  const summary = fixture.real.stdout.trim().split(/\r?\n/).at(-1)
  assert.match(summary, /: removed 1, kept 16; by reason: /)
  assert.ok(summary.includes(`${REASON.DIRTY} 2`), summary)
  assert.ok(summary.includes(`${REASON.IGNORED} 3`), summary)
  assert.ok(summary.includes(`${REASON.LOCKED} 1`), summary)
  assert.ok(summary.includes(`${REASON.MAIN} 1`), summary)
})

test('--quiet prints the removals and the summary, no kept line', () => {
  const lines = reportLines({
    dryRun: false,
    quiet: true,
    results: [
      { branch: 'feat/a', kept: null, path: 'C:/wt/a' },
      { branch: 'feat/b', kept: REASON.DIRTY, path: 'C:/wt/b' }
    ]
  })
  assert.deepEqual(lines, [
    'prune-worktrees: removed C:/wt/a (feat/a)',
    `prune-worktrees: removed 1, kept 1; by reason: ${REASON.DIRTY} 1`
  ])
})

test('outside a git repository it exits 1 and removes nothing', () => {
  const outside = scratchRoot({ prefix: 'prune-outside-' })
  const result = spawnSync(process.execPath, [SCRIPT], {
    cwd: outside,
    encoding: 'utf8',
    env: gitFreeEnv()
  })
  assert.equal(result.status, EXIT_FAILED)
  assert.match(result.stderr, /nothing was removed/)
})

// The fast-forward of the main checkout fires that checkout's own
// post-merge, which would start the pruner again from there.
test('a run started from inside a prune exits 0 at once and prints nothing', () => {
  const outside = scratchRoot({ prefix: 'prune-nested-' })
  const result = spawnSync(process.execPath, [SCRIPT], {
    cwd: outside,
    encoding: 'utf8',
    env: { ...gitFreeEnv(), [NESTED_RUN_VARIABLE]: '1' }
  })
  assert.equal(result.status, EXIT_OK, result.stderr)
  assert.equal(result.stdout, '')
  assert.equal(result.stderr, '')
})

// A branch that moved between the decision and the removal keeps the
// commits it gained.
test('a branch whose tip moved since it was judged is kept when its worktree goes', () => {
  const scratch = scratchRoot({ prefix: 'prune-moved-' })
  const root = join(scratch, 'main')
  const path = join(scratch, 'moved')
  git({ args: ['init', '-q', '-b', MAIN, root], cwd: scratch })
  git({ args: ['commit', '-q', '--allow-empty', '-m', 'init'], cwd: root })
  git({
    args: ['worktree', 'add', '-q', '-b', 'feat/moved', path],
    cwd: root
  })
  const judged = git({ args: ['rev-parse', 'HEAD'], cwd: path })
  git({ args: ['commit', '-q', '--allow-empty', '-m', 'late'], cwd: path })
  const result = removeWorktree({
    root,
    worktree: { branch: 'feat/moved', path, sha: judged }
  })
  assert.equal(result.kept, null)
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.match(result.detail, /feat\/moved/u)
  assert.match(
    git({ args: ['branch', '--list', 'feat/moved'], cwd: root }),
    /feat\/moved/u
  )
})

test('a branch still at its judged tip is deleted with its worktree, and its config with it', () => {
  const scratch = scratchRoot({ prefix: 'prune-judged-' })
  const root = join(scratch, 'main')
  const path = join(scratch, 'judged')
  git({ args: ['init', '-q', '-b', MAIN, root], cwd: scratch })
  git({ args: ['commit', '-q', '--allow-empty', '-m', 'init'], cwd: root })
  git({
    args: ['worktree', 'add', '-q', '-b', 'feat/judged', path],
    cwd: root
  })
  git({
    args: ['config', 'branch.feat/judged.remote', 'origin'],
    cwd: root
  })
  const judged = git({ args: ['rev-parse', 'HEAD'], cwd: path })
  const result = removeWorktree({
    root,
    worktree: { branch: 'feat/judged', path, sha: judged }
  })
  assert.equal(result.kept, null)
  assert.equal(result.detail, undefined)
  assert.equal(
    git({ args: ['branch', '--list', 'feat/judged'], cwd: root }),
    ''
  )
  const config = spawnSync(
    'git',
    ['config', '--get-regexp', '^branch\\.feat/judged\\.'],
    { cwd: root, encoding: 'utf8', env: gitFreeEnv() }
  )
  assert.equal(config.stdout, '')
})

test('an unknown option throws, naming it', () => {
  assert.throws(
    () => optionsFrom({ argv: ['node', 'x.mjs', '--all'] }),
    /--all/
  )
})

test('--dry-run and --quiet are read', () => {
  assert.deepEqual(
    optionsFrom({ argv: ['node', 'x.mjs', '--dry-run', '--quiet'] }),
    { dryRun: true, finishOrphans: false, quiet: true }
  )
})

// pnpm stores a package as a junction, here one into a directory outside
// the worktree: removing the worktree removes the link and keeps what it
// points at, and a junction whose target is gone is removed too.
test('a left directory goes, and a junction in it is not followed', () => {
  const scratch = scratchRoot({ prefix: 'prune-leftover-' })
  const target = join(scratch, 'store')
  const leftover = join(scratch, 'worktree')
  mkdirSync(target)
  writeFileSync(join(target, 'kept.txt'), 'store\n')
  mkdirSync(join(leftover, 'node_modules'), { recursive: true })
  writeFileSync(join(leftover, 'node_modules', 'a.txt'), 'a\n')
  symlinkSync(target, join(leftover, 'node_modules', 'pkg'), 'junction')
  symlinkSync(
    join(scratch, 'missing'),
    join(leftover, 'node_modules', 'broken'),
    'junction'
  )
  removeLeftover({ path: leftover })
  assert.ok(!existsSync(leftover), `${leftover} still exists`)
  assert.equal(readFileSync(join(target, 'kept.txt'), 'utf8'), 'store\n')
})

test('post-merge runs the prune from the main checkout', () => {
  assert.ok(!fixture.currentAfterPostMerge, fixture.postMerge.output)
  assert.ok(
    fixture.postMerge.output.includes(
      `removed ${forward({ path: fixture.current })} (feat/current)`
    ),
    fixture.postMerge.output
  )
})

test('post-merge exits 0 and lists no kept line', () => {
  assert.equal(fixture.postMerge.status, EXIT_OK, fixture.postMerge.output)
  assert.ok(!fixture.postMerge.output.includes(': kept '))
})

test('post-merge exits 0 in a repository with no origin, since there is nothing to prune', () => {
  const scratch = scratchRoot({ prefix: 'prune-post-merge-' })
  const repository = join(scratch, 'repository')
  git({ args: ['init', '-q', repository], cwd: scratch })
  installPostMerge({ main: repository })
  const run = runPostMerge({ cwd: repository })
  assert.equal(run.status, EXIT_OK, run.output)
  assert.match(run.output, /prune-worktrees: no origin remote, so nothing to prune/u)
})

test('post-merge fails when the prune fails, so the failure is seen', () => {
  const scratch = scratchRoot({ prefix: 'prune-post-merge-' })
  const repository = join(scratch, 'repository')
  git({ args: ['init', '-q', repository], cwd: scratch })
  git({
    args: ['remote', 'add', 'origin', join(scratch, 'missing.git')],
    cwd: repository
  })
  installPostMerge({ main: repository })
  const run = runPostMerge({ cwd: repository })
  assert.notEqual(run.status, EXIT_OK, run.output)
  assert.match(run.output, /prune-worktrees: .*nothing was removed/su)
})

// A main checkout one commit behind its origin: a bare origin whose default
// branch is `branch` and whose first commit holds README.md, b.txt and the
// `* text=auto` this repository's `.gitattributes` sets; the main clone; and
// a second clone that pushes `push`, by default a change to README.md.
// `prepare` runs in the main clone before the command does, which starts
// under `env`.
const behindMain = ({
  args = [],
  branch = MAIN,
  env = gitFreeEnv(),
  prepare = () => {},
  push = { [README]: 'README v2\n' }
}) => {
  const scratch = scratchRoot({ prefix: 'prune-forward-' })
  const origin = join(scratch, 'origin.git')
  const main = join(scratch, 'main')
  const pusher = join(scratch, 'pusher')
  git({
    args: ['init', '-q', '--bare', '-b', branch, origin],
    cwd: scratch
  })
  git({
    args: ['fast-import', '--quiet'],
    cwd: origin,
    input: [
      `commit refs/heads/${branch}`,
      `committer ${COMMITTER}`,
      data({ text: 'init' }),
      'M 100644 inline .gitattributes',
      data({ text: '* text=auto\n' }),
      `M 100644 inline ${README}`,
      data({ text: README_TEXT }),
      `M 100644 inline ${OTHER}`,
      data({ text: OTHER_TEXT }),
      ''
    ].join('\n')
  })
  git({
    args: ['clone', '-q', ...BYTE_ENDINGS, origin, main],
    cwd: scratch
  })
  git({
    args: ['clone', '-q', ...BYTE_ENDINGS, origin, pusher],
    cwd: scratch
  })
  Object.entries(push).forEach(([file, text]) =>
    writeFileSync(join(pusher, file), text)
  )
  git({ args: ['add', '--all'], cwd: pusher })
  git({ args: ['commit', '-q', '-m', 'v2'], cwd: pusher })
  git({ args: ['push', '-q', 'origin', branch], cwd: pusher })
  const before = git({ args: ['rev-parse', 'HEAD'], cwd: main })
  prepare({ main })
  const run = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: main,
    encoding: 'utf8',
    env
  })
  return {
    before,
    head: git({ args: ['rev-parse', 'HEAD'], cwd: main }),
    main,
    other: readFileSync(join(main, OTHER), 'utf8'),
    readme: readFileSync(join(main, README), 'utf8'),
    run,
    tip: git({ args: ['rev-parse', `origin/${branch}`], cwd: main })
  }
}

// Rewrites a checked-out file with the other line endings and nothing else.
// Under `* text=auto` a checkout writes the platform's endings, CRLF on
// Windows and LF elsewhere, so the change starts from what is on disk.
const flipEndings = ({ path }) => {
  const text = readFileSync(path, 'utf8')
  const flipped = text.includes('\r\n')
    ? text.replaceAll('\r\n', '\n')
    : text.replaceAll('\n', '\r\n')
  writeFileSync(path, flipped)
  return flipped
}

// The line that says the main checkout stayed one commit behind, and why.
const leftLine = ({ main, reason }) =>
  `left the main checkout ${forward({ path: main })} 1 commit behind ` +
  `origin/${MAIN}: ${reason}`

test('a main checkout on main behind origin is fast-forwarded', () => {
  const { head, main, run, tip } = behindMain({})
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, tip)
  assert.ok(
    run.stdout.includes(
      `fast-forwarded the main checkout ${forward({ path: main })} by ` +
        `1 commit to origin/${MAIN}`
    ),
    run.stdout
  )
})

test("the default branch is origin's, whatever its name", () => {
  const { head, main, run, tip } = behindMain({ branch: 'trunk' })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, tip)
  assert.ok(
    run.stdout.includes(
      `fast-forwarded the main checkout ${forward({ path: main })} by ` +
        '1 commit to origin/trunk'
    ),
    run.stdout
  )
})

test('the summary stays the last line after a fast-forward', () => {
  const { run } = behindMain({})
  const lines = run.stdout.trim().split(/\r?\n/)
  assert.match(lines.at(-1), /: removed 0, kept 1; by reason: /)
})

test('a dry run names the fast-forward and does not move the checkout', () => {
  const { before, head, main, run } = behindMain({ args: ['--dry-run'] })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.ok(
    run.stdout.includes(
      `would fast-forward the main checkout ${forward({ path: main })} by ` +
        `1 commit to origin/${MAIN}`
    ),
    run.stdout
  )
})

test('a local change the fast-forward would overwrite stays, unmoved', () => {
  const { before, head, main, readme, run } = behindMain({
    prepare: ({ main: checkout }) =>
      writeFileSync(join(checkout, README), 'local edit\n')
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.equal(readme, 'local edit\n')
  assert.ok(
    run.stdout.includes(
      leftLine({ main, reason: `${LOCAL_CHANGES}: ${README}` })
    ),
    run.stdout
  )
})

test('a file that differs only in its line endings blocks the fast-forward and stays', () => {
  const flipped = {}
  const { before, head, main, readme, run } = behindMain({
    prepare: ({ main: checkout }) => {
      flipped.text = flipEndings({ path: join(checkout, README) })
    }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.equal(readme, flipped.text)
  assert.ok(
    run.stdout.includes(
      leftLine({ main, reason: `${LOCAL_CHANGES}: ${README}` })
    ),
    run.stdout
  )
})

// Plan row 3.3: any tracked local change blocks the fast-forward, not only
// one in a file the fast-forward would update.
test('a local change to a file the fast-forward does not touch blocks it too', () => {
  const { before, head, main, other, run } = behindMain({
    prepare: ({ main: checkout }) =>
      writeFileSync(join(checkout, OTHER), 'b edited\n')
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.equal(other, 'b edited\n')
  assert.ok(
    run.stdout.includes(
      leftLine({ main, reason: `${LOCAL_CHANGES}: ${OTHER}` })
    ),
    run.stdout
  )
})

test('a line-ending-only change to a file the fast-forward does not touch blocks it', () => {
  const flipped = {}
  const { before, head, main, other, run } = behindMain({
    prepare: ({ main: checkout }) => {
      flipped.text = flipEndings({ path: join(checkout, OTHER) })
    }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.equal(other, flipped.text)
  assert.ok(
    run.stdout.includes(
      leftLine({ main, reason: `${LOCAL_CHANGES}: ${OTHER}` })
    ),
    run.stdout
  )
})

test('a staged change blocks the fast-forward, and a dry run says so', () => {
  const stage = ({ main: checkout }) => {
    writeFileSync(join(checkout, OTHER), 'b staged\n')
    git({ args: ['add', OTHER], cwd: checkout })
  }
  const real = behindMain({ prepare: stage })
  const dry = behindMain({ args: ['--dry-run'], prepare: stage })
  assert.equal(real.run.status, EXIT_OK, real.run.stderr)
  assert.equal(real.head, real.before)
  assert.ok(
    real.run.stdout.includes(
      leftLine({ main: real.main, reason: `${LOCAL_CHANGES}: ${OTHER}` })
    ),
    real.run.stdout
  )
  assert.ok(
    dry.run.stdout.includes(
      leftLine({
        main: dry.main,
        reason: `${LOCAL_CHANGES}: ${OTHER}`
      }).replace('left the', 'would leave the')
    ),
    dry.run.stdout
  )
})

test("git's refusal is named by its first line that is not a hint, with the files it lists", () => {
  const { before, head, main, run } = behindMain({
    prepare: ({ main: checkout }) =>
      writeFileSync(join(checkout, PUSHED_FILE), 'local\n'),
    push: { [PUSHED_FILE]: 'upstream\n' }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.ok(run.stdout.includes(leftLine({ main, reason: 'error: ' })))
  assert.match(
    run.stdout,
    new RegExp(`would be overwritten by merge: ${PUSHED_FILE}$`, 'mu')
  )
})

test("a main checkout that diverged is left with git's fatal line, not a hint", () => {
  const { head, main, run, tip } = behindMain({
    prepare: ({ main: checkout }) =>
      git({
        args: ['commit', '-q', '--allow-empty', '-m', 'local'],
        cwd: checkout
      })
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.notEqual(head, tip)
  const line = run.stdout
    .split(/\r?\n/u)
    .find((one) => one.includes('left the main checkout'))
  assert.ok(line?.startsWith('prune-worktrees: left'), run.stdout)
  assert.ok(
    line.includes(
      `${forward({ path: main })} 1 commit behind origin/${MAIN}: fatal: `
    ),
    line
  )
  assert.doesNotMatch(line, /hint:/u)
})

test('a main checkout on another branch is not moved', () => {
  const { before, head, main, run } = behindMain({
    prepare: ({ main: checkout }) =>
      git({ args: ['switch', '-q', '-c', 'feat/local'], cwd: checkout })
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.ok(
    run.stdout.includes(
      `left the main checkout ${forward({ path: main })} on feat/local, ` +
        `not ${MAIN}`
    ),
    run.stdout
  )
})

test('a main checkout already at its origin prints no line for it', () => {
  assert.doesNotMatch(
    fixture.real.stdout,
    /fast-forward|left the main checkout/
  )
})

test('with no origin/HEAD the default branch is unknown: it exits 1, names the fix and moves nothing', () => {
  const { before, head, run } = behindMain({
    prepare: ({ main: checkout }) => {
      git({
        args: ['config', 'remote.origin.followRemoteHEAD', 'never'],
        cwd: checkout
      })
      git({
        args: ['symbolic-ref', '--delete', 'refs/remotes/origin/HEAD'],
        cwd: checkout
      })
    }
  })
  assert.equal(run.status, EXIT_FAILED, run.stdout)
  assert.equal(head, before)
  assert.match(run.stderr, /git remote set-head origin --auto/)
  assert.match(run.stderr, /nothing was removed/)
})

// The command starts with the hook's GIT_DIR and GIT_INDEX_FILE in its
// environment, as `.husky/post-merge` starts it, so its own git calls must
// drop them.
test("END TO END: under a hook's GIT_DIR, the fixture and the command keep to the scratch repositories and the hook's repository is left alone", () => {
  const { decoyWritten, result } = withHookGitDir({
    use: () => behindMain({ env: { ...process.env } })
  })
  assert.equal(decoyWritten, false)
  assert.equal(result.run.status, EXIT_OK, result.run.stderr)
  assert.equal(result.head, result.tip)
})

// A bare origin, its main clone, a forge clone that merges pull requests,
// and one linked worktree per branch: each branch pushed, merged into main
// by the forge with a merge commit, and deleted on origin, which leaves the
// main clone behind. `hook` gives the main clone the real post-merge.
const mergedWorktrees = ({ branches, hook }) => {
  const scratch = scratchRoot({ prefix: 'prune-merged-' })
  const origin = join(scratch, 'origin.git')
  const main = join(scratch, 'main')
  const forge = join(scratch, 'forge')
  git({
    args: ['init', '-q', '--bare', '-b', MAIN, origin],
    cwd: scratch
  })
  git({
    args: ['clone', '-q', ...BYTE_ENDINGS, origin, main],
    cwd: scratch
  })
  writeFileSync(join(main, README), README_TEXT)
  git({ args: ['add', README], cwd: main })
  git({ args: ['commit', '-q', '-m', 'init'], cwd: main })
  git({ args: ['push', '-q', 'origin', MAIN], cwd: main })
  git({ args: ['remote', 'set-head', 'origin', '--auto'], cwd: main })
  if (hook) installPostMerge({ main })
  git({
    args: ['clone', '-q', ...BYTE_ENDINGS, origin, forge],
    cwd: scratch
  })
  const paths = Object.fromEntries(
    branches.map((branch) => {
      const path = join(scratch, branch.replaceAll('/', '-'))
      git({
        args: [
          'worktree',
          'add',
          '-q',
          '-b',
          branch,
          path,
          `origin/${MAIN}`
        ],
        cwd: main
      })
      writeFileSync(join(path, fileOf({ branch })), textOf({ branch }))
      git({ args: ['add', '--all'], cwd: path })
      git({ args: ['commit', '-q', '-m', branch], cwd: path })
      git({ args: ['push', '-q', '-u', 'origin', branch], cwd: path })
      git({ args: ['fetch', '-q'], cwd: forge })
      git({
        args: [
          'merge',
          '-q',
          '--no-ff',
          '-m',
          `Merge pull request from owner/${branch}`,
          `origin/${branch}`
        ],
        cwd: forge
      })
      git({ args: ['push', '-q', 'origin', MAIN], cwd: forge })
      git({
        args: ['push', '-q', 'origin', '--delete', branch],
        cwd: forge
      })
      return [branch, path]
    })
  )
  return { main, paths }
}

const prune = ({ args = [], cwd, env = gitFreeEnv() }) =>
  spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8', env })

test("the worktree the command runs in survives the post-merge hook the main checkout's fast-forward fires", () => {
  const { main, paths } = mergedWorktrees({
    branches: ['feat/current'],
    hook: true
  })
  const current = paths['feat/current']
  const run = prune({
    cwd: current,
    env: {
      ...gitFreeEnv(),
      GIT_DIR: join(main, '.git', 'worktrees', 'feat-current')
    }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.match(run.stdout, /fast-forwarded the main checkout/u)
  assert.ok(
    existsSync(join(current, README)),
    'the worktree it runs in was emptied'
  )
  assert.match(
    git({ args: ['worktree', 'list', '--porcelain'], cwd: main }),
    /refs\/heads\/feat\/current/u
  )
})

;['--skip-worktree', '--assume-unchanged'].forEach((flag) => {
  test(`a local edit hidden by ${flag} keeps its worktree`, () => {
    const { main, paths } = mergedWorktrees({
      branches: ['feat/hidden'],
      hook: false
    })
    const hidden = paths['feat/hidden']
    git({ args: ['update-index', flag, README], cwd: hidden })
    writeFileSync(join(hidden, README), HIDDEN_EDIT)
    const run = prune({ cwd: main })
    assert.equal(run.status, EXIT_OK, run.stderr)
    assert.ok(existsSync(join(hidden, README)), run.stdout)
    assert.equal(readFileSync(join(hidden, README), 'utf8'), HIDDEN_EDIT)
    assert.ok(
      run.stdout.includes(
        keptLine({
          branch: 'feat/hidden',
          path: hidden,
          reason: `${REASON.HIDDEN}: ${README}`
        })
      ),
      run.stdout
    )
  })
})

// A remote that accepts the connection and never answers: the system
// completes the handshake while the test waits on the command, and git waits
// for a reply that never comes. `close` destroys every socket it accepted,
// so a git the command did not stop ends too.
const stalledRemote = async () => {
  const sockets = []
  const server = createServer((socket) => {
    socket.on('error', () => {})
    sockets.push(socket)
  })
  await new Promise((done) => server.listen(0, LOOPBACK, done))
  return {
    close: async () => {
      await new Promise((done) => setImmediate(done))
      sockets.forEach((socket) => socket.destroy())
      await new Promise((done) => server.close(done))
    },
    url: `git://${LOOPBACK}:${server.address().port}/origin.git`
  }
}

test('a fetch that outlasts its bound skips the prune and the fast-forward, says why and exits 0', async () => {
  const branch = 'feat/stalled'
  const { main, paths } = mergedWorktrees({
    branches: [branch],
    hook: false
  })
  git({ args: ['fetch', '-q', '--prune'], cwd: main })
  const originUrl = git({
    args: ['remote', 'get-url', 'origin'],
    cwd: main
  })
  const before = git({ args: ['rev-parse', 'HEAD'], cwd: main })
  const remote = await stalledRemote()
  git({ args: ['remote', 'set-url', 'origin', remote.url], cwd: main })
  const run = spawnSync(process.execPath, [SCRIPT, '--quiet'], {
    cwd: main,
    encoding: 'utf8',
    env: { ...gitFreeEnv(), [FETCH_SECONDS_VARIABLE]: '1' },
    timeout: STALL_GUARD_MS
  })
  await remote.close()
  assert.equal(run.status, EXIT_OK, `${run.error ?? ''} ${run.stderr}`)
  assert.equal(
    run.stdout.trim(),
    'prune-worktrees: skipped: git fetch --prune origin did not finish ' +
      'within 1 s, so no worktree was removed and the main checkout was ' +
      'not moved'
  )
  assert.equal(run.stderr, '')
  assert.ok(existsSync(paths[branch]), `${paths[branch]} was removed`)
  assert.match(
    git({ args: ['branch', '--list', branch], cwd: main }),
    /feat\/stalled/u
  )
  assert.equal(git({ args: ['rev-parse', 'HEAD'], cwd: main }), before)
  // The same repositories with a remote that answers: the worktree the
  // stalled run kept goes, and the main checkout moves.
  git({ args: ['remote', 'set-url', 'origin', originUrl], cwd: main })
  const answered = prune({ cwd: main })
  assert.equal(answered.status, EXIT_OK, answered.stderr)
  assert.ok(!existsSync(paths[branch]), answered.stdout)
  assert.notEqual(git({ args: ['rev-parse', 'HEAD'], cwd: main }), before)
})

// An ssh command that writes its pid to the file its first argument names
// and never answers: git starts it, through a shell on Windows, and waits
// on it, so the fetch is stopped at its bound with that tree below it.
const STALLED_SSH_SOURCE =
  "require('node:fs').writeFileSync(process.argv[2], String(process.pid)); " +
  'setInterval(() => {}, 1000)'
const SSH_BOUND_SECONDS = '3'
const ENDED_WITHIN_MS = 10_000
const POLL_MS = 100

const isRunning = ({ pid }) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

// Polls every POLL_MS until the process has ended, for ENDED_WITHIN_MS at most.
const endedWithin = async ({ pid, waited = 0 }) => {
  if (!isRunning({ pid })) return true
  if (waited >= ENDED_WITHIN_MS) return false
  await new Promise((done) => setTimeout(done, POLL_MS))
  return endedWithin({ pid, waited: waited + POLL_MS })
}

// On POSIX the bound stops git alone, so the ssh command still runs once the
// pruner has returned; `finally` ends it.
test('a fetch stopped at its bound ends the processes git started on Windows, and git alone on POSIX', async () => {
  const isWindows = process.platform === 'win32'
  const { main, paths } = mergedWorktrees({
    branches: ['feat/stalled-ssh'],
    hook: false
  })
  const scratch = scratchRoot({ prefix: 'prune-ssh-' })
  const stall = join(scratch, 'stalled-ssh.cjs')
  const pidFile = join(scratch, 'ssh.pid')
  writeFileSync(stall, STALLED_SSH_SOURCE)
  git({
    args: [
      'config',
      'core.sshCommand',
      [process.execPath, stall, pidFile]
        .map((path) => `"${forward({ path })}"`)
        .join(' ')
    ],
    cwd: main
  })
  git({ args: ['config', 'ssh.variant', 'simple'], cwd: main })
  git({
    args: ['remote', 'set-url', 'origin', `ssh://${LOOPBACK}/origin.git`],
    cwd: main
  })
  const ssh = { pid: undefined }
  try {
    const run = spawnSync(process.execPath, [SCRIPT, '--quiet'], {
      cwd: main,
      encoding: 'utf8',
      env: { ...gitFreeEnv(), [FETCH_SECONDS_VARIABLE]: SSH_BOUND_SECONDS },
      timeout: STALL_GUARD_MS
    })
    assert.ok(existsSync(pidFile), `the ssh command never started: ${run.stderr}`)
    ssh.pid = Number(readFileSync(pidFile, 'utf8'))
    assert.equal(run.status, EXIT_OK, `${run.error ?? ''} ${run.stderr}`)
    assert.match(run.stdout, /skipped: git fetch --prune origin did not finish/u)
    assert.ok(existsSync(paths['feat/stalled-ssh']))
    const sshEnded = isWindows
      ? await endedWithin({ pid: ssh.pid })
      : !isRunning({ pid: ssh.pid })
    assert.equal(sshEnded, isWindows, `the ssh command is ${ssh.pid}`)
  } finally {
    if (ssh.pid !== undefined && isRunning({ pid: ssh.pid })) {
      process.kill(ssh.pid)
    }
  }
})

test('a fetch that fails with nothing on stderr names its error or its exit code, never undefined', () => {
  const args = ['fetch', '--quiet', '--prune', 'origin']
  const silent = fetchFailureOf({ args, cwd: '/r', run: { code: 128, stderr: '' } })
  assert.equal(silent.message, 'git fetch --quiet --prune origin failed in /r: exited 128')
  assert.equal(silent.status, 128)
  const unstarted = fetchFailureOf({
    args,
    cwd: '/r',
    run: { code: null, error: new Error('spawn git ENOENT'), stderr: '' }
  })
  assert.equal(unstarted.message, 'git fetch --quiet --prune origin failed in /r: spawn git ENOENT')
  // git's own words win, as before.
  const loud = fetchFailureOf({
    args,
    cwd: '/r',
    run: { code: 1, stderr: 'fatal: no remote\n' }
  })
  assert.equal(loud.message, 'git fetch --quiet --prune origin failed in /r: fatal: no remote')
})

test('the fetch is bound to 30 s unless PRUNE_WORKTREES_FETCH_SECONDS names another positive number', () => {
  assert.equal(fetchSecondsFrom({ env: {} }), 30)
  assert.equal(
    fetchSecondsFrom({ env: { [FETCH_SECONDS_VARIABLE]: '2.5' } }),
    2.5
  )
})

;['', '0', '-1', 'soon', 'Infinity'].forEach((value) => {
  test(`PRUNE_WORKTREES_FETCH_SECONDS="${value}" throws, naming the variable and the value`, () => {
    assert.throws(
      () => fetchSecondsFrom({ env: { [FETCH_SECONDS_VARIABLE]: value } }),
      (error) =>
        error.message.includes(FETCH_SECONDS_VARIABLE) &&
        error.message.includes(`"${value}"`)
    )
  })
})

// Node takes a timeout in whole milliseconds only; a bound that is not one
// is rounded up, so the run either fetches or skips, and git never reads
// as failed.
;['0.0001', '1.0005'].forEach((value) => {
  test(`PRUNE_WORKTREES_FETCH_SECONDS="${value}" bounds the fetch in whole milliseconds, rounded up`, () => {
    const { run } = behindMain({
      args: ['--dry-run'],
      env: { ...gitFreeEnv(), [FETCH_SECONDS_VARIABLE]: value }
    })
    assert.equal(run.status, EXIT_OK, run.stderr)
    assert.equal(run.stderr, '')
    assert.doesNotMatch(run.stdout, /out of range/u)
  })
})

// A worktree judged clean that is given an ignored file nothing rebuilds
// before its turn comes, as one written while the pruner removes the
// others: the check just before the removal reads the worktree again.
test('an ignored file written after the decision keeps the worktree, and the file stays', () => {
  const branch = 'feat/late-ignored'
  const { main, paths } = mergedWorktrees({
    branches: [branch],
    hook: false
  })
  appendFileSync(join(main, '.git', 'info', 'exclude'), `\n${ENV_FILE}\n`)
  const path = paths[branch]
  const sha = git({ args: ['rev-parse', 'HEAD'], cwd: path })
  writeFileSync(join(path, ENV_FILE), LATE_ENV)
  const result = removeIfStillClean({
    root: main,
    worktree: { branch, path, sha }
  })
  assert.equal(result.kept, REASON.IGNORED)
  assert.equal(result.detail, ENV_FILE)
  assert.equal(readFileSync(join(path, ENV_FILE), 'utf8'), LATE_ENV)
  assert.match(
    git({ args: ['worktree', 'list', '--porcelain'], cwd: main }),
    /refs\/heads\/feat\/late-ignored/u
  )
  assert.match(
    git({ args: ['branch', '--list', branch], cwd: main }),
    /feat\/late-ignored/u
  )
})

test('a worktree still clean just before its removal goes, and its branch with it', () => {
  const branch = 'feat/still-clean'
  const { main, paths } = mergedWorktrees({
    branches: [branch],
    hook: false
  })
  const path = paths[branch]
  const sha = git({ args: ['rev-parse', 'HEAD'], cwd: path })
  const result = removeIfStillClean({
    root: main,
    worktree: { branch, path, sha }
  })
  assert.equal(result.kept, null)
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.equal(git({ args: ['branch', '--list', branch], cwd: main }), '')
})

test('a dry run over a main checkout that diverged says git would not fast-forward it', () => {
  const local = {}
  const { head, main, run } = behindMain({
    args: ['--dry-run'],
    prepare: ({ main: checkout }) => {
      git({
        args: ['commit', '-q', '--allow-empty', '-m', 'local'],
        cwd: checkout
      })
      local.sha = git({ args: ['rev-parse', 'HEAD'], cwd: checkout })
    }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, local.sha)
  assert.ok(
    run.stdout.includes(
      leftLine({ main, reason: DIVERGED }).replace(
        'left the',
        'would leave the'
      )
    ),
    run.stdout
  )
  assert.doesNotMatch(run.stdout, /would fast-forward/u)
})

test("a dry run over an untracked file the fast-forward would overwrite names git's refusal and touches nothing", () => {
  const { before, head, main, run } = behindMain({
    args: ['--dry-run'],
    prepare: ({ main: checkout }) =>
      writeFileSync(join(checkout, PUSHED_FILE), 'local\n'),
    push: { [PUSHED_FILE]: 'upstream\n' }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.equal(readFileSync(join(main, PUSHED_FILE), 'utf8'), 'local\n')
  assert.ok(!existsSync(join(main, '.git', 'index.lock')))
  const line = run.stdout
    .split(/\r?\n/u)
    .find((one) =>
      one.includes(`the main checkout ${forward({ path: main })}`)
    )
  assert.ok(
    line?.startsWith(
      `prune-worktrees: would leave the main checkout ${forward({ path: main })} ` +
        `1 commit behind origin/${MAIN}: error: `
    ),
    run.stdout
  )
  assert.match(line, /new\.txt.*would be overwritten/u)
})

// `git merge --ff-only` refreshes the index's stat data before it checks
// the files it updates; the fixture's upstream commit changes README.md.
test('a dry run over a tracked file whose timestamp alone changed says it would fast-forward', () => {
  const { before, head, main, run } = behindMain({
    args: ['--dry-run'],
    prepare: ({ main: checkout }) => {
      const later = new Date(Date.now() + 60_000)
      utimesSync(join(checkout, README), later, later)
    }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.ok(
    run.stdout.includes(
      `would fast-forward the main checkout ${forward({ path: main })} by 1 commit to origin/${MAIN}`
    ),
    run.stdout
  )
  assert.doesNotMatch(run.stdout, /not uptodate/u)
})

// A git working in the main checkout holds its `index.lock`: the dry run
// reads a copy of the index and takes no lock there.
test("an index.lock in the main checkout leaves the dry run's prediction as it was, and stays", () => {
  const lock = {}
  const { before, head, main, run } = behindMain({
    args: ['--dry-run'],
    prepare: ({ main: checkout }) => {
      lock.path = join(checkout, '.git', 'index.lock')
      writeFileSync(lock.path, '')
    }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.ok(
    run.stdout.includes(
      `would fast-forward the main checkout ${forward({ path: main })} by 1 commit to origin/${MAIN}`
    ),
    run.stdout
  )
  assert.ok(existsSync(lock.path), `${lock.path} was removed`)
})

// A main checkout whose branch has no commit: git cannot count how far
// behind it is, so the last step fails after the removals. git's message
// spans lines, and the line that ends the run follows it.
test('a step that fails after the removals still reports what was removed, and exits 1', () => {
  const branch = 'feat/before-failure'
  const { main, paths } = mergedWorktrees({
    branches: [branch],
    hook: false
  })
  git({ args: ['update-ref', '-d', `refs/heads/${MAIN}`], cwd: main })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_FAILED, run.stdout)
  assert.ok(!existsSync(paths[branch]), run.stdout)
  assert.ok(
    run.stdout.includes(
      `removed ${forward({ path: paths[branch] })} (${branch})`
    ),
    run.stdout
  )
  assert.match(run.stdout, /: removed 1, kept 1; by reason: /u)
  assert.match(
    run.stderr,
    /^prune-worktrees: git rev-list .+ — 1 worktree was removed before it failed, listed above\.$/msu
  )
  assert.doesNotMatch(run.stderr, /nothing was removed/u)
})

// The worktree of `branch`, merged, with `.atl/` ignored as the template's
// `.gitignore` ignores it, holding `files`.
const atlWorktree = ({ branch, files }) => {
  const { main, paths } = mergedWorktrees({
    branches: [branch],
    hook: false
  })
  appendFileSync(join(main, '.git', 'info', 'exclude'), '\n.atl/\n')
  Object.entries(files).forEach(([file, text]) => {
    mkdirSync(dirname(join(paths[branch], file)), { recursive: true })
    writeFileSync(join(paths[branch], file), text)
  })
  return { main, path: paths[branch] }
}

test('an .atl/ that holds only the two skill-registry files does not keep the worktree', () => {
  const branch = 'feat/atl-registry'
  const { main, path } = atlWorktree({ branch, files: SKILL_REGISTRY })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(!existsSync(path), run.stdout)
  assert.ok(
    run.stdout.includes(`removed ${forward({ path })} (${branch})`),
    run.stdout
  )
})

// `notes.md` sits beside the registry and is a file of the same kind:
// only the names tell it from the two the skill-registry skill writes.
test('an .atl/ that holds anything besides the skill-registry files keeps the worktree, and it all stays', () => {
  const branch = 'feat/atl-notes'
  const files = { ...SKILL_REGISTRY, [ATL_NOTES]: 'notes\n' }
  const { main, path } = atlWorktree({ branch, files })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  Object.entries(files).forEach(([file, text]) =>
    assert.equal(readFileSync(join(path, file), 'utf8'), text)
  )
  assert.ok(
    run.stdout.includes(
      keptLine({ branch, path, reason: `${REASON.IGNORED}: .atl/` })
    ),
    run.stdout
  )
})

// A `pnpm` first on the path that records each call, its arguments and the
// directory it ran in, writes `rewrite` to the lockfile of that directory
// when given, as an install that resolves anew does, then exits with
// `exit` after `waitMs`: a `.cmd` on Windows, which the pruner reaches
// through cmd.exe, a shell script elsewhere. `env` is the pruner's
// environment with that path first.
const LOCKFILE = 'pnpm-lock.yaml'
const LOCK_TEXT = 'lockfileVersion: 9.0\n'
// The owner, 2026-11-25 (translated from Spanish): "Change to pnpm i".
const INSTALL_ARGS = ['install']
const RETRY = 'run `pnpm install`'
const REWRITTEN_LOCK = 'lockfileVersion: 9.0\n# resolved again\n'
const STALLED_INSTALL_MS = 60_000

const fakePnpm = ({ exit = 0, rewrite, waitMs = 0 } = {}) => {
  const bin = scratchRoot({ prefix: 'prune-fake-pnpm-' })
  const log = join(bin, 'calls.log')
  const recorder = join(bin, 'record.mjs')
  writeFileSync(
    recorder,
    [
      "import { appendFileSync, writeFileSync } from 'node:fs'",
      `appendFileSync(${JSON.stringify(log)}, JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }) + '\\n')`,
      rewrite === undefined
        ? ''
        : `writeFileSync(${JSON.stringify(LOCKFILE)}, ${JSON.stringify(rewrite)})`,
      `setTimeout(() => process.exit(${exit}), ${waitMs})`
    ].join('\n')
  )
  if (process.platform === 'win32') {
    writeFileSync(
      join(bin, 'pnpm.cmd'),
      `@"${process.execPath}" "${recorder}" %*\r\n`
    )
  } else {
    writeFileSync(
      join(bin, 'pnpm'),
      `#!/bin/sh\nexec "${process.execPath}" "${recorder}" "$@"\n`,
      { mode: 0o755 }
    )
  }
  const env = gitFreeEnv()
  const pathKey =
    Object.keys(env).find((key) => key.toUpperCase() === 'PATH') ?? 'PATH'
  env[pathKey] = [bin, env[pathKey]].join(delimiter)
  return {
    calls: () =>
      existsSync(log)
        ? readFileSync(log, 'utf8')
            .split(/\r?\n/u)
            .filter((line) => line !== '')
            .map((line) => JSON.parse(line))
        : [],
    env
  }
}

const ranLine = ({ main }) =>
  `prune-worktrees: ${LOCKFILE} changed, so it ran pnpm install in ` +
  forward({ path: main })

const failedLine = ({ main, why }) =>
  `prune-worktrees: ${LOCKFILE} changed and pnpm install ${why}; ` +
  `${RETRY} in ${forward({ path: main })}`

// The one line an install that rewrote the lockfile adds: never a
// `git checkout --`, which in a checkout other worktrees share has wiped
// other sessions' work.
const rewroteLine = ({ main }) =>
  `prune-worktrees: pnpm install rewrote ${LOCKFILE} in ` +
  `${forward({ path: main })}; commit it on a branch, or run ` +
  `\`git restore --source=HEAD -- ${LOCKFILE}\` (this discards the ` +
  "install's lockfile change)"

const linesOf = ({ run }) => run.stdout.trim().split(/\r?\n/u)

test('a fast-forward that changes pnpm-lock.yaml runs pnpm install', () => {
  const pnpm = fakePnpm()
  const { head, main, run, tip } = behindMain({
    env: pnpm.env,
    push: { [LOCKFILE]: LOCK_TEXT }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(run.stderr, '')
  assert.equal(head, tip)
  const calls = pnpm.calls()
  assert.deepEqual(
    calls.map(({ args }) => args),
    [INSTALL_ARGS]
  )
  assert.equal(resolve(calls[0].cwd), resolve(main))
  const lines = linesOf({ run })
  assert.ok(lines.includes(ranLine({ main })), run.stdout)
  assert.ok(
    !lines.some((line) => line.includes('rewrote')),
    `an install that left the lockfile said it rewrote it:\n${run.stdout}`
  )
  assert.match(lines.at(-1), /: removed 0, kept 1; by reason: /u)
})

test('an install that rewrites pnpm-lock.yaml says so in one line, under --quiet too, and the run exits 0', () => {
  ;[[], ['--quiet']].forEach((args) => {
    const pnpm = fakePnpm({ rewrite: REWRITTEN_LOCK })
    const { head, main, run, tip } = behindMain({
      args,
      env: pnpm.env,
      push: { [LOCKFILE]: LOCK_TEXT }
    })
    assert.equal(run.status, EXIT_OK, run.stderr)
    assert.equal(head, tip)
    assert.equal(pnpm.calls().length, 1)
    assert.equal(
      readFileSync(join(main, LOCKFILE), 'utf8'),
      REWRITTEN_LOCK,
      'the run touched the lockfile the install wrote'
    )
    const lines = linesOf({ run })
    assert.deepEqual(
      lines.filter((line) => line.includes('rewrote')),
      [rewroteLine({ main })]
    )
    assert.match(lines.at(-1), /: removed 0, kept 1; by reason: /u)
  })
})

test('an install that fails or outlasts PRUNE_WORKTREES_INSTALL_SECONDS names the command to run, and the run exits 0', () => {
  const failing = fakePnpm({ exit: 1 })
  const failed = behindMain({
    args: ['--quiet'],
    env: failing.env,
    push: { [LOCKFILE]: LOCK_TEXT }
  })
  assert.equal(failed.run.status, EXIT_OK, failed.run.stderr)
  assert.equal(failed.head, failed.tip)
  assert.equal(failing.calls().length, 1)
  assert.deepEqual(linesOf({ run: failed.run }), [
    `prune-worktrees: fast-forwarded the main checkout ${forward({ path: failed.main })} ` +
      `by 1 commit to origin/${MAIN}`,
    failedLine({ main: failed.main, why: 'exited 1' }),
    `prune-worktrees: removed 0, kept 1; by reason: ${REASON.MAIN} 1`
  ])

  const stalled = fakePnpm({ waitMs: STALLED_INSTALL_MS })
  const started = Date.now()
  const stopped = behindMain({
    args: ['--quiet'],
    env: { ...stalled.env, [INSTALL_SECONDS_VARIABLE]: '1' },
    push: { [LOCKFILE]: LOCK_TEXT }
  })
  assert.ok(
    Date.now() - started < STALLED_INSTALL_MS,
    'the run waited for the stalled install'
  )
  assert.equal(stopped.run.status, EXIT_OK, stopped.run.stderr)
  assert.equal(stopped.head, stopped.tip)
  assert.ok(
    linesOf({ run: stopped.run }).includes(
      failedLine({ main: stopped.main, why: 'did not finish within 1 s' })
    ),
    stopped.run.stdout
  )
})

test('a dry run says it would install after a fast-forward that changes pnpm-lock.yaml, and installs nothing', () => {
  const pnpm = fakePnpm()
  const { before, head, main, run } = behindMain({
    args: ['--dry-run'],
    env: pnpm.env,
    push: { [LOCKFILE]: LOCK_TEXT }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(head, before)
  assert.deepEqual(pnpm.calls(), [])
  assert.ok(
    linesOf({ run }).includes(
      `prune-worktrees: ${LOCKFILE} changes with the fast-forward, so it ` +
        'would run pnpm install in ' +
        forward({ path: main })
    ),
    run.stdout
  )
  assert.match(linesOf({ run }).at(-1), /^prune-worktrees: not covered: /u)
})

test('under --quiet an install that succeeds prints no line of its own', () => {
  const pnpm = fakePnpm()
  const { main, run } = behindMain({
    args: ['--quiet'],
    env: pnpm.env,
    push: { [LOCKFILE]: LOCK_TEXT }
  })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(pnpm.calls().length, 1)
  assert.deepEqual(linesOf({ run }), [
    `prune-worktrees: fast-forwarded the main checkout ${forward({ path: main })} ` +
      `by 1 commit to origin/${MAIN}`,
    `prune-worktrees: removed 0, kept 1; by reason: ${REASON.MAIN} 1`
  ])
})

// The base behaviour, pinned: a fast-forward that leaves the lockfile as it
// was installs nothing, and the real run and the dry run print exactly the
// lines they printed before the install existed.
test('a fast-forward that leaves pnpm-lock.yaml as it was installs nothing and prints what it printed before', () => {
  const pnpm = fakePnpm()
  const real = behindMain({ env: pnpm.env })
  assert.equal(real.run.status, EXIT_OK, real.run.stderr)
  assert.equal(real.head, real.tip)
  assert.deepEqual(linesOf({ run: real.run }), [
    `prune-worktrees: ${keptLine({ branch: MAIN, path: real.main, reason: REASON.MAIN })}`,
    `prune-worktrees: fast-forwarded the main checkout ${forward({ path: real.main })} ` +
      `by 1 commit to origin/${MAIN}`,
    `prune-worktrees: removed 0, kept 1; by reason: ${REASON.MAIN} 1`
  ])
  const dry = behindMain({ args: ['--dry-run'], env: pnpm.env })
  assert.equal(dry.run.status, EXIT_OK, dry.run.stderr)
  assert.deepEqual(linesOf({ run: dry.run }), [
    `prune-worktrees: ${keptLine({ branch: MAIN, path: dry.main, reason: REASON.MAIN })}`,
    `prune-worktrees: would fast-forward the main checkout ${forward({ path: dry.main })} ` +
      `by 1 commit to origin/${MAIN}`,
    `prune-worktrees: would remove 0, kept 1; by reason: ${REASON.MAIN} 1`,
    `prune-worktrees: not covered: ${NOT_COVERED}`
  ])
  assert.deepEqual(pnpm.calls(), [])
})

test('an invalid PRUNE_WORKTREES_INSTALL_SECONDS is read only when an install is due', () => {
  const pnpm = fakePnpm()
  ;['0', 'ten', ''].forEach((value) => {
    const { head, main, run, tip } = behindMain({
      env: { ...pnpm.env, [INSTALL_SECONDS_VARIABLE]: value }
    })
    assert.equal(run.status, EXIT_OK, `${value}: ${run.stderr}`)
    assert.equal(run.stderr, '', value)
    assert.equal(head, tip, value)
    assert.deepEqual(linesOf({ run }), [
      `prune-worktrees: ${keptLine({ branch: MAIN, path: main, reason: REASON.MAIN })}`,
      `prune-worktrees: fast-forwarded the main checkout ${forward({ path: main })} ` +
        `by 1 commit to origin/${MAIN}`,
      `prune-worktrees: removed 0, kept 1; by reason: ${REASON.MAIN} 1`
    ])
  })
  const due = behindMain({
    args: ['--quiet'],
    env: { ...pnpm.env, [INSTALL_SECONDS_VARIABLE]: '0' },
    push: { [LOCKFILE]: LOCK_TEXT }
  })
  assert.equal(due.run.status, EXIT_OK, due.run.stderr)
  assert.equal(due.head, due.tip)
  assert.ok(
    linesOf({ run: due.run }).includes(
      failedLine({
        main: due.main,
        why:
          `was not run: ${INSTALL_SECONDS_VARIABLE} must be a positive ` +
          'number of seconds, not "0"'
      })
    ),
    due.run.stdout
  )
  assert.deepEqual(pnpm.calls(), [])
})

test('the install is bound to 120 s unless PRUNE_WORKTREES_INSTALL_SECONDS names another positive number', () => {
  assert.equal(installSecondsFrom({ env: {} }), 120)
  assert.equal(
    installSecondsFrom({ env: { [INSTALL_SECONDS_VARIABLE]: '2.5' } }),
    2.5
  )
  ;['', '0', 'ten'].forEach((value) =>
    assert.throws(
      () =>
        installSecondsFrom({ env: { [INSTALL_SECONDS_VARIABLE]: value } }),
      (error) =>
        error.message.includes(INSTALL_SECONDS_VARIABLE) &&
        error.message.includes(`"${value}"`),
      value
    )
  )
})

test('the root package runs this suite from validate', () => {
  const { scripts } = JSON.parse(readFileSync(ROOT_PACKAGE, 'utf8'))
  assert.equal(
    scripts['worktrees:prune'],
    'node scripts/prune-worktrees.mjs'
  )
  assert.equal(
    scripts['worktrees:prune:test'],
    'node --test scripts/prune-worktrees.test.mjs'
  )
  // validate runs the gate registry, so the suite is one of its steps, and
  // one the standard profile, the one CI runs, runs.
  const { steps } = JSON.parse(
    readFileSync(join(HERE, '..', '.agents/contracts/gates.json'), 'utf8')
  )
  assert.ok(
    steps.some(
      ({ id, profile }) =>
        id === 'worktrees:prune:test' && profile === 'standard'
    )
  )
})

// ---------------------------------------------------------------------------
// A removal git ends partway (PRUNE-06): the worktree counts as removed once
// git no longer lists it, and its leftover folder is tried again.
// ---------------------------------------------------------------------------

const LEFTOVER_WAITS_MS = [250, 500, 750]

// The error a delete of a file another process holds open throws.
const busy = ({ path }) =>
  Object.assign(
    new Error(`EBUSY: resource busy or locked, unlink '${path}'`),
    { code: 'EBUSY', path }
  )

// A leftover directory holding `done/a.txt`, which a delete removes, and
// `locked/z.js`, which a fake delete reports as held.
const leftoverTree = ({ prefix }) => {
  const leftover = join(scratchRoot({ prefix }), 'worktree')
  ;['done/a.txt', 'locked/z.js'].forEach((file) => {
    mkdirSync(dirname(join(leftover, file)), { recursive: true })
    writeFileSync(join(leftover, file), 'x\n')
  })
  return { done: join(leftover, 'done'), leftover }
}

test('a leftover delete that fails partway is tried again until the directory goes', () => {
  const { done, leftover } = leftoverTree({ prefix: 'prune-retry-' })
  const tries = { count: 0 }
  const waits = []
  /** @type {import('node:fs')} */
  const fs = {
    rmSync: (path, options) => {
      tries.count += 1
      if (tries.count < 3) {
        if (existsSync(done)) rmSync(done, { recursive: true })
        throw busy({ path: join(path, 'locked', 'z.js') })
      }
      rmSync(path, options)
    }
  }
  const residue = removeLeftover({
    fs,
    path: leftover,
    wait: ({ ms }) => waits.push(ms)
  })
  assert.equal(residue, undefined)
  assert.ok(!existsSync(leftover), `${leftover} still exists`)
  assert.equal(tries.count, 3)
  assert.deepEqual(waits, [250, 500])
})

test('a leftover that stays after every try is named by its path', () => {
  const { leftover } = leftoverTree({ prefix: 'prune-residue-' })
  const locked = join(leftover, 'locked', 'z.js')
  const tries = { count: 0 }
  const waits = []
  const fs = {
    rmSync: () => {
      tries.count += 1
      throw busy({ path: locked })
    }
  }
  const residue = removeLeftover({
    fs,
    path: leftover,
    wait: ({ ms }) => waits.push(ms)
  })
  assert.equal(tries.count, 4)
  assert.deepEqual(waits, LEFTOVER_WAITS_MS)
  assert.ok(residue.startsWith(forward({ path: leftover })), residue)
  assert.ok(residue.includes(locked), residue)
  assert.ok(existsSync(locked))
})

const HELD_DIR = join('node_modules', 'held')
// The holder ends itself after a minute should a case never release it.
const HOLDER_SCRIPT =
  "process.stdout.write('held'); setTimeout(() => {}, 60000)"
const READ_ONLY_DIR = 0o555
const WRITABLE_DIR = 0o755
const INT32_BYTES = 4

const sleepSync = ({ ms }) =>
  Atomics.wait(
    new Int32Array(new SharedArrayBuffer(INT32_BYTES)),
    0,
    0,
    ms
  )

const restoreMode = ({ dir }) => {
  try {
    chmodSync(dir, WRITABLE_DIR)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

// Holds `dir` so that no delete removes it or what it holds: on Windows a
// process runs in it, elsewhere it is read-only. `release` ends the hold and
// runs once; on Windows the directory is free some milliseconds after it
// returns.
const holdDirectory = async ({ dir }) => {
  const state = { released: false }
  const once1 = ({ release }) => () => {
    if (state.released) return
    state.released = true
    release()
  }
  if (process.platform !== 'win32') {
    chmodSync(dir, READ_ONLY_DIR)
    return { release: once1({ release: () => restoreMode({ dir }) }) }
  }
  const holder = spawn(process.execPath, ['-e', HOLDER_SCRIPT], {
    cwd: dir,
    stdio: ['ignore', 'pipe', 'ignore']
  })
  await once(holder.stdout, 'data')
  return { release: once1({ release: () => holder.kill() }) }
}

// A repository on main and its merged worktree `feat/held`, clean, whose
// ignored `node_modules/held/` holds one file.
const heldRepository = () => {
  const scratch = scratchRoot({ prefix: 'prune-held-' })
  const main = join(scratch, 'main')
  const path = join(scratch, 'held')
  git({ args: ['init', '-q', '-b', MAIN, main], cwd: scratch })
  appendFileSync(join(main, '.git', 'info', 'exclude'), 'node_modules/\n')
  writeFileSync(join(main, README), README_TEXT)
  git({ args: ['add', README], cwd: main })
  git({ args: ['commit', '-q', '-m', 'init'], cwd: main })
  git({
    args: ['worktree', 'add', '-q', '-b', 'feat/held', path],
    cwd: main
  })
  mkdirSync(join(path, HELD_DIR), { recursive: true })
  writeFileSync(join(path, HELD_DIR, 'z.js'), 'z\n')
  const sha = git({ args: ['rev-parse', 'HEAD'], cwd: path })
  return { main, path, worktree: { branch: 'feat/held', path, sha } }
}

// `git worktree remove` deletes the `.git` file and the registration even
// when the delete of the directory stops partway, as on Windows at a held
// file: the worktree is then removed, and what stays is named.
test('a worktree git unregisters before its removal fails is removed, its folder finished', async () => {
  const { main, path, worktree } = heldRepository()
  const hold = await holdDirectory({ dir: join(path, HELD_DIR) })
  try {
    const result = removeWorktree({ root: main, wait: () => {}, worktree })
    assert.equal(result.kept, null, result.detail)
    assert.ok(
      result.leftover?.startsWith(forward({ path })),
      String(result.leftover)
    )
    assert.ok(
      !git({ args: ['worktree', 'list', '--porcelain'], cwd: main }).includes(
        'feat/held'
      )
    )
    assert.equal(git({ args: ['branch', '--list', 'feat/held'], cwd: main }), '')
    const [line] = reportLines({
      dryRun: false,
      quiet: true,
      results: [result]
    })
    assert.ok(
      line.includes(`; its directory stays: ${forward({ path })}`),
      line
    )
  } finally {
    hold.release()
  }
})

test('a failed remove whose worktree list git cannot read is kept, and nothing is deleted', async () => {
  const { main, path, worktree } = heldRepository()
  const hold = await holdDirectory({ dir: join(path, HELD_DIR) })
  const removes = { count: 0 }
  try {
    const result = removeWorktree({
      fs: {
        rmSync: () => {
          removes.count += 1
        }
      },
      listRegistered: () => {
        throw new Error('git worktree list could not run')
      },
      root: main,
      wait: () => {},
      worktree
    })
    assert.equal(result.kept, REASON.REMOVE_FAILED)
    assert.equal(removes.count, 0)
    assert.ok(existsSync(path), `${path} was deleted`)
    assert.notEqual(git({ args: ['branch', '--list', 'feat/held'], cwd: main }), '')
  } finally {
    hold.release()
  }
})

test('a held directory released between tries goes whole, with its branch', async () => {
  const { main, path, worktree } = heldRepository()
  const hold = await holdDirectory({ dir: join(path, HELD_DIR) })
  const tries = { waits: 0 }
  try {
    const result = removeWorktree({
      root: main,
      wait: ({ ms }) => {
        tries.waits += 1
        hold.release()
        sleepSync({ ms })
      },
      worktree
    })
    assert.equal(result.kept, null, result.detail)
    assert.equal(result.leftover, undefined)
    assert.ok(!existsSync(path), `${path} still exists`)
    assert.ok(tries.waits >= 1, 'the delete was not tried again')
    assert.equal(git({ args: ['branch', '--list', 'feat/held'], cwd: main }), '')
  } finally {
    hold.release()
  }
})

test('a folder git left after a removal is recorded, with its branch and tip', async () => {
  const { main, path, worktree } = heldRepository()
  const hold = await holdDirectory({ dir: join(path, HELD_DIR) })
  try {
    const result = removeWorktree({ root: main, wait: () => {}, worktree })
    assert.equal(result.kept, null, result.detail)
    assert.ok(
      result.leftover?.startsWith(forward({ path })),
      String(result.leftover)
    )
    assert.equal(git({ args: ['branch', '--list', 'feat/held'], cwd: main }), '')
    const records = JSON.parse(
      readFileSync(join(main, '.git', LEFTOVERS), 'utf8')
    )
    assert.deepEqual(
      records.map((record) => ({ ...record, time: typeof record.time })),
      [
        {
          branch: 'feat/held',
          path: forward({ path }),
          sha: worktree.sha,
          time: 'string'
        }
      ]
    )
  } finally {
    hold.release()
  }
})

// ---------------------------------------------------------------------------
// Each removal is announced before it starts (PRUNE-07).
// ---------------------------------------------------------------------------

test('each removal is announced before git removes it', () => {
  const path = forward({ path: fixture.paths['feat/merged'] })
  const lines = fixture.real.stdout.split(/\r?\n/u)
  const announced = lines.indexOf(
    `prune-worktrees: removing ${path} (feat/merged)`
  )
  const removed = lines.indexOf(
    `prune-worktrees: removed ${path} (feat/merged)`
  )
  assert.ok(announced >= 0, fixture.real.stdout)
  assert.ok(announced < removed, fixture.real.stdout)
})

test('a removal git refuses is announced before it is tried', () => {
  const { main, path, worktree } = heldRepository()
  writeFileSync(join(path, UNSAVED_FILE), 'unsaved\n')
  const announced = []
  const result = removeWorktree({
    announce: ({ line }) =>
      announced.push({
        line,
        listed: git({ args: ['worktree', 'list', '--porcelain'], cwd: main })
      }),
    root: main,
    worktree
  })
  assert.equal(result.kept, REASON.REMOVE_FAILED)
  assert.equal(announced.length, 1)
  assert.equal(
    announced[0].line,
    `prune-worktrees: removing ${forward({ path })} (feat/held)`
  )
  assert.ok(announced[0].listed.includes('feat/held'), 'it was gone already')
})

test('a dry run announces no removal', () => {
  assert.ok(!fixture.dryRun.stdout.includes('removing '), fixture.dryRun.stdout)
})

test('a failure after a removal started does not say nothing was removed', () => {
  const started = failureLine({
    message: 'git worktree prune failed',
    results: [],
    started: true
  })
  assert.ok(!started.includes('nothing was removed'), started)
  assert.match(started, /a removal had started; the last "removing" line above names it/u)
  const idle = failureLine({ message: 'git worktree prune failed', results: [] })
  assert.match(idle, /nothing was removed/u)
  const done = failureLine({
    message: 'x',
    results: [{ kept: null }],
    started: true
  })
  assert.match(done, /1 worktree was removed before it failed/u)
})

// ---------------------------------------------------------------------------
// The kept worktrees are listed by the age of their last commit (PRUNE-08).
// ---------------------------------------------------------------------------

const AGE_HEADING =
  'prune-worktrees: worktrees kept, by the age of their last commit, oldest first:'
const DAY_MS = 86_400_000

test('the kept worktrees are listed by the age of their last commit, oldest first', () => {
  const now = Date.UTC(2026, 10, 26)
  const aged = ({ branch, days, kept = REASON.DIRTY }) => ({
    branch,
    committedAt: now - days * DAY_MS,
    kept,
    path: `C:/wt/${branch}`
  })
  const lines = reportLines({
    dryRun: false,
    main: { behind: 0, moved: false, path: 'C:/wt/main' },
    now,
    quiet: false,
    results: [
      aged({ branch: 'main', days: 900, kept: REASON.MAIN }),
      aged({ branch: 'recent', days: 2 }),
      aged({ branch: 'oldest', days: 40, kept: REASON.IGNORED }),
      aged({ branch: 'current', days: 800, kept: REASON.CURRENT }),
      aged({ branch: 'middle', days: 9 }),
      { branch: 'unknown', kept: REASON.DIRTY, path: 'C:/wt/unknown' }
    ]
  })
  const at = lines.indexOf(AGE_HEADING)
  assert.ok(at >= 0, lines.join('\n'))
  assert.deepEqual(lines.slice(at + 1, at + 4), [
    `prune-worktrees:   40 d  C:/wt/oldest (oldest): ${REASON.IGNORED}`,
    `prune-worktrees:    9 d  C:/wt/middle (middle): ${REASON.DIRTY}`,
    `prune-worktrees:    2 d  C:/wt/recent (recent): ${REASON.DIRTY}`
  ])
  assert.ok(
    !lines.some((line) => /\d d {2}C:\/wt\/(?:main|current|unknown) /u.test(line)),
    lines.join('\n')
  )
  const none = reportLines({
    dryRun: false,
    now,
    quiet: false,
    results: [aged({ branch: 'main', days: 3, kept: REASON.MAIN })]
  })
  assert.ok(!none.includes(AGE_HEADING))
})

test('a real run lists each kept worktree by its age, and --quiet does not', () => {
  const branch = 'feat/kept-by-age'
  const { main, paths } = mergedWorktrees({ branches: [branch], hook: false })
  writeFileSync(join(paths[branch], UNSAVED_FILE), 'unsaved\n')
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  const lines = run.stdout.split(/\r?\n/u)
  const at = lines.indexOf(AGE_HEADING)
  assert.ok(at >= 0, run.stdout)
  assert.match(
    lines[at + 1],
    new RegExp(
      `^prune-worktrees: +\\d+ d  ${forward({ path: paths[branch] }).replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')} \\(${branch}\\): `,
      'u'
    )
  )
  const quiet = prune({ args: ['--quiet'], cwd: main })
  assert.equal(quiet.status, EXIT_OK, quiet.stderr)
  assert.ok(!quiet.stdout.includes(AGE_HEADING), quiet.stdout)
})

// ---------------------------------------------------------------------------
// One real prune at a time (PRUNE-12).
// ---------------------------------------------------------------------------

const PRUNE_LOCK = 'prune-worktrees.lock'

// A lock of another prune in the common git directory of `main`, held by
// this test's own process, which runs for as long as the prune does.
const holdPruneLock = ({ main }) => {
  const path = join(main, '.git', PRUNE_LOCK)
  writeFileSync(path, `${process.pid}\nanother-prune\n`)
  return path
}

test('a run that finds another prune holding the lock prints one line, exits 0 and removes nothing', () => {
  const branch = 'feat/locked-out'
  const { main, paths } = mergedWorktrees({ branches: [branch], hook: false })
  const lock = holdPruneLock({ main })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(
    run.stdout.trim(),
    `prune-worktrees: another prune of ${forward({ path: main })} holds ` +
      `${forward({ path: lock })}; this run removes nothing.`
  )
  assert.ok(existsSync(paths[branch]), `${paths[branch]} was removed`)
  assert.ok(existsSync(lock), 'the other prune keeps its lock')
})

test('a real run releases the lock it took', () => {
  const branch = 'feat/releases-lock'
  const { main, paths } = mergedWorktrees({ branches: [branch], hook: false })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(!existsSync(paths[branch]), run.stdout)
  assert.ok(!existsSync(join(main, '.git', PRUNE_LOCK)), 'the lock stays')
})

test('a dry run while another prune holds the lock still prints its plan', () => {
  const branch = 'feat/dry-while-locked'
  const { main, paths } = mergedWorktrees({ branches: [branch], hook: false })
  const lock = holdPruneLock({ main })
  const run = prune({ args: ['--dry-run'], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(
    run.stdout.includes(`would remove ${forward({ path: paths[branch] })}`),
    run.stdout
  )
  assert.ok(existsSync(lock), 'the other prune keeps its lock')
})

// ---------------------------------------------------------------------------
// Orphan folders under the worktree root, judged (PRUNE-13, PRUNE-14): a
// folder a removal ended partway left, with no `.git` and no registration.
// ---------------------------------------------------------------------------

const ORPHAN_AGE_MINUTES = 60
const SECONDS_PER_MINUTE = 60

test('--finish-orphans is read', () => {
  assert.deepEqual(
    optionsFrom({ argv: ['node', 'x.mjs', '--finish-orphans'] }),
    { dryRun: false, finishOrphans: true, quiet: false }
  )
})

// Every entry of the folder at `path`, links not followed, and the folder
// itself, last written `minutes` ago: the pruner reads the newest write
// inside an orphan folder, not the folder's own time.
const ageTree = ({ minutes, path }) => {
  const then = Date.now() / 1000 - minutes * SECONDS_PER_MINUTE
  const visit = ({ entry }) => {
    if (lstatSync(entry).isDirectory()) {
      readdirSync(entry).forEach((child) => visit({ entry: join(entry, child) }))
    }
    utimesSync(entry, then, then)
  }
  visit({ entry: path })
}

// The folder a worktree's removal that ended partway leaves: no `.git`, one
// file below it, last written `ageMinutes` ago, and, when `branch` is given,
// that local branch at the tip of main, which origin holds.
const orphanFolder = ({
  ageMinutes = ORPHAN_AGE_MINUTES,
  branch,
  main,
  name
}) => {
  const path = join(dirname(main), `${basename(main)}-worktrees`, name)
  mkdirSync(join(path, 'node_modules'), { recursive: true })
  writeFileSync(join(path, 'node_modules', 'a.txt'), 'a\n')
  ageTree({ minutes: ageMinutes, path })
  if (branch) git({ args: ['branch', branch], cwd: main })
  return path
}

const orphanLine = ({ branch, path, verb }) =>
  `prune-worktrees: ${verb} orphan folder ${forward({ path })} (${branch})`

test('a dry run names the orphan folder it would finish and deletes nothing', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/ORPH-1', main, name: 'ORPH-1' })
  const waiting = prune({ args: ['--dry-run'], cwd: main })
  assert.equal(waiting.status, EXIT_OK, waiting.stderr)
  assert.ok(
    waiting.stdout.includes(
      `${orphanLine({ branch: 'feat/ORPH-1', path, verb: 'kept' })}: ${REASON.ORPHAN_MANUAL}`
    ),
    waiting.stdout
  )
  const run = prune({ args: ['--dry-run', '--finish-orphans'], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(
    run.stdout.includes(
      orphanLine({ branch: 'feat/ORPH-1', path, verb: 'would remove' })
    ),
    run.stdout
  )
  assert.ok(existsSync(join(path, 'node_modules', 'a.txt')), 'the folder went')
  assert.ok(
    git({ args: ['branch', '--list', 'feat/ORPH-1'], cwd: main }).includes(
      'feat/ORPH-1'
    ),
    'the branch went'
  )
})

test('an orphan folder is kept and named for each reason that keeps it', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const unmerged = git({
    args: ['commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', 'unmerged'],
    cwd: main
  })
  git({ args: ['branch', 'feat/NOT-MERGED', unmerged], cwd: main })
  const elsewhere = join(dirname(main), 'elsewhere')
  git({
    args: ['worktree', 'add', '-q', '-b', 'feat/OUT', elsewhere],
    cwd: main
  })
  git({ args: ['branch', 'fix/DUP'], cwd: main })
  const cases = [
    {
      branch: 'no branch',
      name: 'NO-BRANCH',
      reason: REASON.ORPHAN_NO_BRANCH
    },
    {
      branch: 'several branches',
      branches: ['feat/DUP'],
      detail: 'feat/DUP, fix/DUP',
      name: 'DUP',
      reason: REASON.ORPHAN_AMBIGUOUS
    },
    {
      branch: 'feat/NOT-MERGED',
      name: 'NOT-MERGED',
      reason: REASON.ORPHAN_NOT_MERGED
    },
    {
      branch: 'feat/OUT',
      name: 'OUT',
      reason: REASON.ORPHAN_CHECKED_OUT
    },
    {
      ageMinutes: 1,
      branch: 'feat/FRESH',
      branches: ['feat/FRESH'],
      name: 'FRESH',
      reason: REASON.ORPHAN_YOUNG
    }
  ]
  const paths = cases.map(({ ageMinutes, branches = [], name }) => {
    const path = orphanFolder({ ageMinutes, main, name })
    branches.forEach((branch) =>
      git({ args: ['branch', branch], cwd: main })
    )
    return path
  })
  const run = prune({ args: ['--dry-run', '--finish-orphans'], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  cases.forEach(({ branch, detail, reason }, at) => {
    const line = `${orphanLine({ branch, path: paths[at], verb: 'kept' })}: ${reason}`
    assert.ok(
      run.stdout.includes(detail ? `${line}: ${detail}` : line),
      `${line}\n${run.stdout}`
    )
  })
  assert.ok(!run.stdout.includes('would remove orphan folder'), run.stdout)
})

test('a dry run judges an orphan folder that holds a registered worktree as kept', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/HOLDS', main, name: 'HOLDS' })
  git({
    args: ['worktree', 'add', '-q', '-b', 'feat/INNER', join(path, 'inner')],
    cwd: main
  })
  const run = prune({ args: ['--dry-run', '--finish-orphans'], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(
    run.stdout.includes(
      `${orphanLine({ branch: 'feat/HOLDS', path, verb: 'kept' })}: ${REASON.HOLDS_WORKTREE}`
    ),
    run.stdout
  )
})

// ---------------------------------------------------------------------------
// Orphan folders, finished (PRUNE-13): a real `--finish-orphans` run deletes
// each one it judged finishable, then its branch.
// ---------------------------------------------------------------------------

const FINISH_ORPHANS = '--finish-orphans'

// A repository with one merged worktree and a control orphan folder `CTRL`,
// which every run with `--finish-orphans` finishes, so that a case that
// must leave something alone shows the run did reach its orphan folders.
const orphanRepository = () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const control = orphanFolder({ branch: 'feat/CTRL', main, name: 'CTRL' })
  return { control, main }
}

const finished = ({ control, run }) => {
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(!existsSync(control), `the control folder stays\n${run.stdout}`)
}

test('an orphan folder whose branch is merged goes with its branch, announced first', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/ORPH-1', main, name: 'ORPH-1' })
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  const lines = run.stdout.split(/\r?\n/u)
  const announced = lines.indexOf(
    orphanLine({ branch: 'feat/ORPH-1', path, verb: 'removing' })
  )
  const removed = lines.indexOf(
    orphanLine({ branch: 'feat/ORPH-1', path, verb: 'removed' })
  )
  assert.ok(announced >= 0 && announced < removed, run.stdout)
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.equal(git({ args: ['branch', '--list', 'feat/ORPH-1'], cwd: main }), '')
})

test('the main checkout is fast-forwarded before any orphan folder is deleted', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/ORPH-1', main, name: 'ORPH-1' })
  // The post-merge the fast-forward fires records whether the folder was
  // still on disk at that moment.
  const record = join(dirname(main), 'at-fast-forward')
  writeFileSync(
    join(main, '.git', 'hooks', 'post-merge'),
    [
      '#!/bin/sh',
      `if [ -d "${forward({ path })}" ]; then echo present; ` +
        `else echo gone; fi > "${forward({ path: record })}"`,
      ''
    ].join('\n'),
    { mode: 0o755 }
  )
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(readFileSync(record, 'utf8').trim(), 'present')
  assert.ok(!existsSync(path), `${path} still exists`)
})

// A folder judged finishable, then changed before its delete: the run reads
// the registered worktrees again and deletes nothing.
const finishable = () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/ORPH-1', main, name: 'ORPH-1' })
  const sha = git({ args: ['rev-parse', 'feat/ORPH-1'], cwd: main })
  const orphan = { branch: 'feat/ORPH-1', orphan: true, path: forward({ path }), sha }
  const deletes = { count: 0 }
  const fs = {
    rmSync: () => {
      deletes.count += 1
    }
  }
  return { deletes, fs, main, orphan, path }
}

const keptBy = ({ listRegistered = () => () => new Set(), reason, setup = () => {} }) => {
  const { deletes, fs, main, orphan, path } = finishable()
  setup({ path })
  const result = finishOrphan({
    fs,
    listRegistered: listRegistered({ path }),
    orphan,
    root: main
  })
  assert.equal(result.kept, reason)
  assert.equal(deletes.count, 0)
  assert.ok(existsSync(path), `${path} was deleted`)
  assert.notEqual(git({ args: ['branch', '--list', 'feat/ORPH-1'], cwd: main }), '')
}

test('an orphan folder that holds a worktree registered by the time of its delete is kept, and nothing is deleted', () => {
  keptBy({
    listRegistered: ({ path }) => () => new Set([join(path, 'inner')]),
    reason: REASON.HOLDS_WORKTREE
  })
})

test('an orphan folder registered as a worktree by the time of its delete is kept, and nothing is deleted', () => {
  keptBy({
    listRegistered: ({ path }) => () => new Set([path]),
    reason: REASON.ORPHAN_BECAME_WORKTREE
  })
})

test('an orphan folder that holds a .git by the time of its delete is kept, and nothing is deleted', () => {
  keptBy({
    reason: REASON.ORPHAN_BECAME_WORKTREE,
    setup: ({ path }) => writeFileSync(join(path, '.git'), 'gitdir: x\n')
  })
})

test('an orphan folder whose worktree list git cannot read again is kept, and nothing is deleted', () => {
  keptBy({
    listRegistered: () => () => {
      throw new Error('git worktree list could not run')
    },
    reason: REASON.UNREADABLE
  })
})

test('an orphan folder that gains a file nothing writes again by the time of its delete is kept, and nothing is deleted', () => {
  keptBy({
    reason: REASON.ORPHAN_HOLDS_FILES,
    setup: ({ path }) => writeFileSync(join(path, 'notes.txt'), 'notes\n')
  })
})

// ---------------------------------------------------------------------------
// Orphan folders holding files nothing writes again (PRUNE-16): a file that
// is no install or build output and differs from the tip the folder was
// judged at keeps the folder.
// ---------------------------------------------------------------------------

// An old orphan folder `HELD` whose merged branch is at main's tip, holding
// `files` (path → text) beside its `node_modules/`, after a run that
// finishes orphan folders.
const heldFolder = ({ files }) => {
  const { control, main } = orphanRepository()
  const path = orphanFolder({ branch: 'feat/HELD', main, name: 'HELD' })
  Object.entries(files).forEach(([file, text]) => {
    mkdirSync(dirname(join(path, file)), { recursive: true })
    writeFileSync(join(path, file), text)
  })
  ageTree({ minutes: ORPHAN_AGE_MINUTES, path })
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  return { main, path, run }
}

const heldKept = ({ detail, files }) => {
  const { main, path, run } = heldFolder({ files })
  const line = `${orphanLine({ branch: 'feat/HELD', path, verb: 'kept' })}: ${REASON.ORPHAN_HOLDS_FILES}: ${detail}`
  assert.ok(run.stdout.includes(line), `${line}\n${run.stdout}`)
  Object.keys(files).forEach((file) =>
    assert.ok(existsSync(join(path, file)), `${file} was deleted`)
  )
  assert.notEqual(git({ args: ['branch', '--list', 'feat/HELD'], cwd: main }), '')
}

test('an orphan folder holding a file nothing writes again is kept, named, and stays', () => {
  heldKept({ detail: 'notes.txt', files: { 'notes.txt': 'notes\n' } })
})

test('an orphan folder holding a file whose bytes differ from its branch tip is kept', () => {
  heldKept({ detail: README, files: { [README]: 'README, edited\n' } })
})

test('an orphan folder whose .atl/ holds a note beside the skill registry is kept', () => {
  const files = { ...SKILL_REGISTRY, [ATL_NOTES]: 'notes\n' }
  heldKept({ detail: Object.keys(files).toSorted().join(', '), files })
})

test('an orphan folder names the first five files nothing writes again and counts the rest', () => {
  const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((name) => `${name}.txt`)
  heldKept({
    detail: `${names.slice(0, 5).join(', ')} and 2 more`,
    files: Object.fromEntries(names.map((name) => [name, `${name}\n`]))
  })
})

test('an orphan folder holding only install and build outputs and files its branch tip holds goes', () => {
  const { main, path } = heldFolder({
    files: { ...SKILL_REGISTRY, [README]: README_TEXT, 'dist/app.js': 'app\n' }
  })
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.equal(git({ args: ['branch', '--list', 'feat/HELD'], cwd: main }), '')
})

test('an orphan folder holding a file its branch tip holds, checked out with CRLF line endings, goes', () => {
  const { main, path } = heldFolder({
    files: { [README]: README_TEXT.replaceAll('\n', '\r\n') }
  })
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.equal(git({ args: ['branch', '--list', 'feat/HELD'], cwd: main }), '')
})

// ---------------------------------------------------------------------------
// Folders a removal left behind, recorded (PRUNE-17): a run that finishes
// orphan folders finishes a recorded one by the record's branch and tip,
// whatever its name, and deletes no branch again.
// ---------------------------------------------------------------------------

const LEFT_BRANCH = 'feat/left-behind'

const leftoversOf = ({ main }) => join(main, '.git', LEFTOVERS)

const recordsOf = ({ main }) =>
  JSON.parse(readFileSync(leftoversOf({ main }), 'utf8'))

const recordOf = ({ main, path }) => ({
  branch: LEFT_BRANCH,
  path: forward({ path }),
  sha: git({ args: ['rev-parse', 'HEAD'], cwd: main }),
  time: new Date().toISOString()
})

// A repository with a control orphan folder and the old folder `LEFT` under
// the worktree root, holding `files` beside its `node_modules/`, recorded as
// left by the removal of LEFT_BRANCH at main's tip, a branch that no longer
// exists.
const recordedLeftover = ({ files }) => {
  const { control, main } = orphanRepository()
  const path = orphanFolder({ main, name: 'LEFT' })
  Object.entries(files).forEach(([file, text]) =>
    writeFileSync(join(path, file), text)
  )
  ageTree({ minutes: ORPHAN_AGE_MINUTES, path })
  const record = recordOf({ main, path })
  writeFileSync(leftoversOf({ main }), `${JSON.stringify([record])}\n`)
  return { control, main, path, record }
}

test("a later --finish-orphans run finishes a recorded leftover whose folder name is not its branch's", () => {
  const { control, main, path } = recordedLeftover({ files: {} })
  // A branch of the record's name at the record's tip: no branch is deleted
  // again.
  git({ args: ['branch', LEFT_BRANCH], cwd: main })
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  const lines = run.stdout.split(/\r?\n/u)
  const announced = lines.indexOf(
    orphanLine({ branch: LEFT_BRANCH, path, verb: 'removing' })
  )
  const removed = lines.indexOf(
    orphanLine({ branch: LEFT_BRANCH, path, verb: 'removed' })
  )
  assert.ok(announced >= 0 && announced < removed, run.stdout)
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.deepEqual(recordsOf({ main }), [])
  assert.notEqual(git({ args: ['branch', '--list', LEFT_BRANCH], cwd: main }), '')
})

test('a recorded leftover waits for orphan folders to be finished like any other', () => {
  const { main, path, record } = recordedLeftover({ files: {} })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  const line = `${orphanLine({ branch: LEFT_BRANCH, path, verb: 'kept' })}: ${REASON.ORPHAN_MANUAL}`
  assert.ok(run.stdout.includes(line), `${line}\n${run.stdout}`)
  assert.ok(existsSync(path), `${path} was deleted`)
  assert.deepEqual(recordsOf({ main }), [record])
})

test('a recorded leftover that holds a file nothing writes again is kept and stays', () => {
  const { control, main, path, record } = recordedLeftover({
    files: { 'notes.txt': 'notes\n' }
  })
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  const line = `${orphanLine({ branch: LEFT_BRANCH, path, verb: 'kept' })}: ${REASON.ORPHAN_HOLDS_FILES}: notes.txt`
  assert.ok(run.stdout.includes(line), `${line}\n${run.stdout}`)
  assert.ok(existsSync(join(path, 'notes.txt')), 'notes.txt was deleted')
  assert.deepEqual(recordsOf({ main }), [record])
})

test('a record whose folder is gone is dropped', () => {
  const { control, main, path, record } = recordedLeftover({ files: {} })
  rmSync(path, { recursive: true })
  // A record of a folder outside the worktree root is left as it is.
  const outside = join(dirname(main), 'outside-left')
  mkdirSync(outside)
  const elsewhere = recordOf({ main, path: outside })
  writeFileSync(
    leftoversOf({ main }),
    `${JSON.stringify([record, elsewhere])}\n`
  )
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  assert.deepEqual(recordsOf({ main }), [elsewhere])
  assert.ok(existsSync(outside), `${outside} was deleted`)
  assert.ok(!run.stdout.includes(forward({ path })), run.stdout)
})

test('an unreadable leftover record finishes nothing from it, says so, and leaves the other orphan folders to finish', () => {
  const { control, main, path } = recordedLeftover({ files: {} })
  const damaged = '[{ "branch": \n'
  writeFileSync(leftoversOf({ main }), damaged)
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  const line = `prune-worktrees: the leftover record ${forward({ path: leftoversOf({ main }) })} cannot be read, so no folder is finished from it`
  assert.ok(run.stdout.includes(line), `${line}\n${run.stdout}`)
  assert.ok(existsSync(path), `${path} was deleted`)
  assert.equal(readFileSync(leftoversOf({ main }), 'utf8'), damaged)
})

test('a leftover record file is read only when it lists records with all four fields', () => {
  const record = { branch: 'b', path: 'p', sha: 's', time: 't' }
  assert.deepEqual(parseLeftovers({ text: JSON.stringify([record]) }), {
    records: [record]
  })
  const unreadable = [
    JSON.stringify([{ branch: 'b', path: 'p', time: 't' }]),
    JSON.stringify([{ ...record, sha: '' }]),
    JSON.stringify(record),
    JSON.stringify([null]),
    '['
  ]
  unreadable.forEach((text) =>
    assert.equal(typeof parseLeftovers({ text }).problem, 'string', text)
  )
})

test('a folder outside the worktree root is never touched, even with a merged branch', () => {
  const { control, main } = orphanRepository()
  const outside = join(dirname(main), 'outside', 'OUT-MERGED')
  mkdirSync(join(outside, 'node_modules'), { recursive: true })
  writeFileSync(join(outside, 'node_modules', 'a.txt'), 'a\n')
  git({ args: ['branch', 'feat/OUT-MERGED'], cwd: main })
  finished({ control, run: prune({ args: [FINISH_ORPHANS], cwd: main }) })
  assert.ok(existsSync(join(outside, 'node_modules', 'a.txt')), 'a folder outside was deleted')
  assert.notEqual(git({ args: ['branch', '--list', 'feat/OUT-MERGED'], cwd: main }), '')
})

test('a registered worktree under the worktree root is no orphan, even with no .git', () => {
  const { control, main } = orphanRepository()
  const live = join(dirname(main), `${basename(main)}-worktrees`, 'LIVE')
  git({ args: ['worktree', 'add', '-q', '-b', 'feat/LIVE', live], cwd: main })
  rmSync(join(live, '.git'))
  finished({ control, run: prune({ args: [FINISH_ORPHANS], cwd: main }) })
  assert.ok(existsSync(join(live, README)), 'the registered worktree was deleted')
  assert.notEqual(git({ args: ['branch', '--list', 'feat/LIVE'], cwd: main }), '')
})

test('a folder under the worktree root that holds a .git is no orphan, and stays', () => {
  const { control, main } = orphanRepository()
  const path = orphanFolder({ branch: 'feat/WITHGIT', main, name: 'WITHGIT' })
  writeFileSync(join(path, '.git'), 'gitdir: elsewhere\n')
  finished({ control, run: prune({ args: [FINISH_ORPHANS], cwd: main }) })
  assert.ok(existsSync(join(path, 'node_modules', 'a.txt')), `${path} was deleted`)
  assert.notEqual(git({ args: ['branch', '--list', 'feat/WITHGIT'], cwd: main }), '')
})

test('a junction under the worktree root is no orphan folder, and its target stays', () => {
  const { control, main } = orphanRepository()
  const target = join(dirname(main), 'link-target')
  mkdirSync(target)
  writeFileSync(join(target, 'kept.txt'), 'kept\n')
  const link = join(dirname(main), `${basename(main)}-worktrees`, 'LINK')
  symlinkSync(target, link, 'junction')
  git({ args: ['branch', 'feat/LINK'], cwd: main })
  finished({ control, run: prune({ args: [FINISH_ORPHANS], cwd: main }) })
  assert.equal(readFileSync(join(target, 'kept.txt'), 'utf8'), 'kept\n')
  assert.ok(existsSync(link), 'the junction was deleted')
})

test('an orphan folder that stays keeps its branch and is named', () => {
  const { deletes, main, orphan, path } = finishable()
  const failing = {
    rmSync: () => {
      deletes.count += 1
      throw Object.assign(new Error('EBUSY: resource busy or locked'), {
        code: 'EBUSY'
      })
    }
  }
  const result = finishOrphan({ fs: failing, orphan, root: main, wait: () => {} })
  assert.equal(result.kept, null)
  assert.equal(deletes.count, 4)
  assert.ok(result.leftover.startsWith(forward({ path })), result.leftover)
  assert.notEqual(git({ args: ['branch', '--list', 'feat/ORPH-1'], cwd: main }), '')
  const [line] = reportLines({ dryRun: false, quiet: true, results: [result] })
  assert.ok(line.includes('; its directory stays: '), line)
})

// ---------------------------------------------------------------------------
// Orphan folders wait for a first manual run (PRUNE-14): a run finishes them
// only given --finish-orphans, until one such run leaves none behind and
// writes a marker in the common git directory.
// ---------------------------------------------------------------------------

const ORPHAN_MARKER = 'prune-finish-orphans.enabled'

test('a run before the marker exists reports the orphan folder it could finish and finishes none', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/ORPH-1', main, name: 'ORPH-1' })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(existsSync(join(path, 'node_modules', 'a.txt')), `${path} was deleted`)
  assert.notEqual(git({ args: ['branch', '--list', 'feat/ORPH-1'], cwd: main }), '')
  assert.ok(!existsSync(join(main, '.git', ORPHAN_MARKER)), 'the marker was written')
  assert.ok(
    run.stdout.includes(
      `${orphanLine({ branch: 'feat/ORPH-1', path, verb: 'kept' })}: ${REASON.ORPHAN_MANUAL}`
    ),
    run.stdout
  )
})

test('a --finish-orphans run that finishes every orphan folder it could writes the marker', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/ORPH-1', main, name: 'ORPH-1' })
  const marker = join(main, '.git', ORPHAN_MARKER)
  const dry = prune({ args: ['--dry-run', '--finish-orphans'], cwd: main })
  assert.equal(dry.status, EXIT_OK, dry.stderr)
  assert.ok(!existsSync(marker), 'a dry run wrote the marker')
  const run = prune({ args: ['--finish-orphans'], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.match(readFileSync(marker, 'utf8'), /^\d{4}-\d\d-\d\dT/u)
  assert.ok(
    run.stdout.includes(
      'prune-worktrees: every run finishes orphan folders from now on: ' +
        `${forward({ path: marker })} was written.`
    ),
    run.stdout
  )
})

test('an orphan folder finished with its folder left on disk withholds the marker', async () => {
  assert.equal(orphansFinished({ orphans: [] }), true)
  assert.equal(
    orphansFinished({
      orphans: [{ kept: REASON.ORPHAN_YOUNG }, { kept: null }]
    }),
    true
  )
  assert.equal(
    orphansFinished({
      orphans: [{ kept: null }, { kept: null, leftover: 'C:/wt/ORPH-1: EBUSY' }]
    }),
    false
  )
  // A real run whose delete of one folder stays: the process that holds it
  // (on Windows) or its read-only mode (elsewhere) outlasts the four tries.
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ branch: 'feat/HELD', main, name: 'HELD' })
  const held = join(path, 'node_modules', 'held')
  mkdirSync(held, { recursive: true })
  writeFileSync(join(held, 'z.js'), 'z\n')
  ageTree({ minutes: ORPHAN_AGE_MINUTES, path })
  const hold = await holdDirectory({ dir: held })
  try {
    const run = prune({ args: ['--finish-orphans'], cwd: main })
    assert.equal(run.status, EXIT_OK, run.stderr)
    assert.ok(run.stdout.includes('; its directory stays: '), run.stdout)
    assert.ok(existsSync(held), 'the held folder was deleted')
    assert.notEqual(git({ args: ['branch', '--list', 'feat/HELD'], cwd: main }), '')
    assert.ok(!existsSync(join(main, '.git', ORPHAN_MARKER)), 'the marker was written')
    assert.ok(!run.stdout.includes('every run finishes orphan folders'), run.stdout)
  } finally {
    hold.release()
  }
})

test('once the marker exists a plain run finishes a new orphan folder with its branch', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  writeFileSync(join(main, '.git', ORPHAN_MARKER), `${new Date().toISOString()}\n`)
  const path = orphanFolder({ branch: 'feat/LATER', main, name: 'LATER' })
  const run = prune({ cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(!existsSync(path), `${path} still exists`)
  assert.equal(git({ args: ['branch', '--list', 'feat/LATER'], cwd: main }), '')
})

test('the root package runs the first manual orphan run from worktrees:prune:finish-orphans', () => {
  const { scripts } = JSON.parse(readFileSync(ROOT_PACKAGE, 'utf8'))
  assert.equal(
    scripts['worktrees:prune:finish-orphans'],
    'node scripts/prune-worktrees.mjs --finish-orphans'
  )
})

// ---------------------------------------------------------------------------
// The worktree root reached through a link (PRUNE-13): git records a nested
// worktree by its real path, so the scan reads real paths too.
// ---------------------------------------------------------------------------

test('an orphan folder reached through a linked worktree root keeps the registered worktree inside it', () => {
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const real = join(dirname(main), 'real-root')
  const folder = join(real, 'o')
  mkdirSync(join(folder, 'node_modules'), { recursive: true })
  writeFileSync(join(folder, 'node_modules', 'a.txt'), 'a\n')
  git({ args: ['branch', 'feat/o'], cwd: main })
  const link = join(dirname(main), `${basename(main)}-worktrees`)
  symlinkSync(real, link, process.platform === 'win32' ? 'junction' : 'dir')
  // The nested worktree is added through the link; git records its real path.
  git({
    args: ['worktree', 'add', '-q', '-b', 'feat/inner', join(link, 'o', 'inner')],
    cwd: main
  })
  const precious = join(folder, 'inner', 'precious.txt')
  writeFileSync(precious, 'precious\n')
  ageTree({ minutes: ORPHAN_AGE_MINUTES, path: folder })
  const run = prune({ args: ['--finish-orphans'], cwd: main })
  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.ok(
    run.stdout.includes(
      `${orphanLine({ branch: 'feat/o', path: folder, verb: 'kept' })}: ${REASON.HOLDS_WORKTREE}`
    ),
    run.stdout
  )
  assert.ok(existsSync(precious), 'the worktree inside the folder was deleted')
  assert.notEqual(git({ args: ['branch', '--list', 'feat/o'], cwd: main }), '')
})

test('an orphan folder holding a nested repository is kept', () => {
  const { control, main } = orphanRepository()
  const path = orphanFolder({ branch: 'feat/NEST-REPO', main, name: 'NEST-REPO' })
  const nested = join(path, 'work', 'sub')
  mkdirSync(nested, { recursive: true })
  git({ args: ['init', '-q', '-b', MAIN], cwd: nested })
  writeFileSync(join(nested, 'unpushed.txt'), 'unpushed\n')
  git({ args: ['add', 'unpushed.txt'], cwd: nested })
  git({ args: ['commit', '-q', '-m', 'unpushed'], cwd: nested })
  ageTree({ minutes: ORPHAN_AGE_MINUTES, path })
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  assert.ok(
    run.stdout.includes(
      `${orphanLine({ branch: 'feat/NEST-REPO', path, verb: 'kept' })}: ${REASON.ORPHAN_HOLDS_GIT}`
    ),
    run.stdout
  )
  assert.ok(existsSync(join(nested, 'unpushed.txt')), 'the nested repository was deleted')
  assert.equal(git({ args: ['log', '--format=%s'], cwd: nested }), 'unpushed')
  assert.notEqual(git({ args: ['branch', '--list', 'feat/NEST-REPO'], cwd: main }), '')
})

// ---------------------------------------------------------------------------
// The default branch is never finished with an orphan folder (PRUNE-13).
// ---------------------------------------------------------------------------

test('a folder named like the default branch is kept, and the default branch is never deleted', () => {
  const { control, main } = orphanRepository()
  const path = orphanFolder({ main, name: MAIN })
  // The main checkout is on another branch, so `main` is checked out nowhere.
  git({ args: ['switch', '-q', '-c', 'work'], cwd: main })
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  assert.ok(
    run.stdout.includes(
      `${orphanLine({ branch: MAIN, path, verb: 'kept' })}: ${REASON.ORPHAN_DEFAULT_BRANCH}`
    ),
    run.stdout
  )
  assert.ok(existsSync(join(path, 'node_modules', 'a.txt')), `${path} was deleted`)
  assert.notEqual(git({ args: ['branch', '--list', MAIN], cwd: main }), '')
})

// ---------------------------------------------------------------------------
// "Recent" is the newest write inside an orphan folder, read by one bounded
// walk (PRUNE-13).
// ---------------------------------------------------------------------------

test('an orphan folder with a file written deep inside a minute ago is kept as written in the last 10 minutes', () => {
  const { control, main } = orphanRepository()
  const path = orphanFolder({ branch: 'feat/DEEP', main, name: 'DEEP' })
  // The folder's own time stays old: only a folder far below it changes.
  const deep = join(path, 'node_modules', 'a', 'b', 'c')
  mkdirSync(deep, { recursive: true })
  writeFileSync(join(deep, 'fresh.txt'), 'fresh\n')
  const then = Date.now() / 1000 - ORPHAN_AGE_MINUTES * SECONDS_PER_MINUTE
  utimesSync(path, then, then)
  const run = prune({ args: [FINISH_ORPHANS], cwd: main })
  finished({ control, run })
  assert.ok(
    run.stdout.includes(
      `${orphanLine({ branch: 'feat/DEEP', path, verb: 'kept' })}: ${REASON.ORPHAN_YOUNG}`
    ),
    run.stdout
  )
  assert.ok(existsSync(join(deep, 'fresh.txt')), `${path} was deleted`)
  assert.notEqual(git({ args: ['branch', '--list', 'feat/DEEP'], cwd: main }), '')
})

test('an orphan folder holding more entries than the walk bound is kept, as one it cannot read is', async () => {
  const { walkOrphan } = await import('./prune-worktrees.mjs')
  const { main } = mergedWorktrees({ branches: ['feat/anchor'], hook: false })
  const path = orphanFolder({ main, name: 'BIG' })
  writeFileSync(join(path, 'b.txt'), 'b\n')
  writeFileSync(join(path, 'c.txt'), 'c\n')
  // node_modules, a.txt, b.txt and c.txt are four entries.
  assert.equal(walkOrphan({ limit: 3, path }), null)
  const walked = walkOrphan({ limit: 4, path })
  assert.equal(walked.git, false)
  assert.equal(typeof walked.newest, 'number')
  const judged = decideOrphan({
    checkedOut: new Set(),
    defaultBranch: MAIN,
    inspect: () => walkOrphan({ limit: 3, path }),
    merged: new Set(['feat/BIG']),
    now: Date.now(),
    path: forward({ path }),
    registered: [],
    upstreams: new Map([['feat/BIG', { sha: 'a'.repeat(40) }]])
  })
  assert.equal(judged.kept, REASON.UNREADABLE)
})
