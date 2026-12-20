// ---------------------------------------------------------------------------
// What the no-force sweep reads (harness/lint-rules LINT-11), and the
// exceptions the LAW "A check is never forced or skipped" of AGENTS.md
// registers, spelled as AGENTS.md spells them; scripts/verify-no-force.test.mjs
// holds the two lists equal. This file and verify-no-force.detect.mjs carry the
// gate's name, so the write guard asks before either is edited: an exception
// is the owner's to register.
// ---------------------------------------------------------------------------

import { fileURLToPath } from 'node:url'

// The repository root: the folder above scripts/.
export const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))

export const PATH_FLAG = '--path'

export const GLOB_SPECIAL = /[.+?^${}()|[\]\\]/gu

// How much of git's listing is read, far past any repository's.
export const LISTING_BYTES = 268_435_456

export const LANGUAGE = Object.freeze({ BASH: 'bash', POWERSHELL: 'powershell' })

// Markdown fences read as commands, by their info string.
export const FENCE_LANGUAGES = Object.freeze({
  bash: LANGUAGE.BASH,
  console: LANGUAGE.BASH,
  powershell: LANGUAGE.POWERSHELL,
  ps1: LANGUAGE.POWERSHELL,
  pwsh: LANGUAGE.POWERSHELL,
  sh: LANGUAGE.BASH,
  shell: LANGUAGE.BASH
})

export const FENCE_OPEN = /^\s*(?<fence>`{3,}|~{3,})\s*(?<info>[\w-]*)/u

// The prompt of a `console` fence: only its lines that start with one are
// commands; the rest is output.
export const CONSOLE_PROMPT = /^\s*[$>]\s+/u

export const FILE_KIND = Object.freeze({
  CODE: /\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/u,
  DECLARATION: /\.d\.[cm]?ts$/u,
  HOOK: /^\.husky\/[^/.]+$/u,
  JSON: /\.json$/u,
  MARKDOWN: /\.md$/u,
  POWERSHELL: /\.ps1$/u,
  SHELL: /\.(?:sh|bash)$/u,
  WORKFLOW: /^\.github\/workflows\/[^/]+\.ya?ml$/u
})

// How many characters open a comment: `//` or `/*`.
export const COMMENT_OPENING = 2

// The calls that start a process: their command string or argument list is
// read as a command line.
export const PROCESS_CALLS = new Set([
  'exec',
  'execa',
  'execaSync',
  'execFile',
  'execFileSync',
  'execSync',
  'fork',
  'spawn',
  'spawnSync'
])

// A word of an argument list that is not a literal, or a doc's placeholder:
// read as a plain word.
export const DYNAMIC_WORD = 'ARG'

export const PLACEHOLDER = /<[A-Za-z][\w./:-]*(?: [\w./:-]+)*>/gu

export const TEST_FUNCTIONS = new Set(['describe', 'it', 'suite', 'test'])

// `skipIf` and `runIf` skip on a condition, which is a skip on some machine.
export const SKIP_MEMBERS = new Set([
  'fixme',
  'runIf',
  'skip',
  'skipIf',
  'todo'
])

export const SKIPPED_TEST_NAMES = new Set(['xdescribe', 'xit', 'xtest'])

export const SKIP_OPTIONS = new Set(['skip', 'todo'])

export const WORKFLOW_SKIP_KEY = 'continue-on-error'

export const HUSKY_OFF = Object.freeze({ key: 'HUSKY', value: '0' })

export const FORCE_KEY = 'force'

// What each finding says to do instead (harness/lint-rules LINT-12).
export const SWEEP_FIX = Object.freeze({
  DIRECTIVE:
    'remove the comment and fix what it hides, in the shape the check asks for',
  FORCE:
    'drop the option, read what it overrides and fix that cause',
  FORCE_TRUE:
    'drop `force: true` and fix what it overrides; a path that may already be gone goes through `removePath` of `@app/tooling/remove-path`',
  HUSKY: "drop `HUSKY: '0'` and fix what the hook refuses",
  JSON: 'repair the file: no command it holds is read until it parses',
  SKIPPED_TEST:
    'run the test: a case that differs by system asserts what each one does, and one that tests nothing is deleted',
  UNREADABLE:
    'write it as a concrete command the reader parses, or tag an example that is no command as `text`',
  WORKFLOW: 'remove the key and fix the step that fails'
})

// The registered exceptions of the LAW, each only in the files its glob names.
export const REGISTERED_EXCEPTIONS = Object.freeze([
  {
    glob: 'scripts/agent-harness/reaper/**',
    option: '/F',
    program: 'taskkill'
  },
  {
    glob: 'packages/tooling/src/process-tree.mjs',
    option: '/F',
    program: 'taskkill'
  },
  {
    glob: '.claude/skills/archify/bin/preview.mjs',
    option: 'force: true',
    program: 'preview.stop'
  }
])
