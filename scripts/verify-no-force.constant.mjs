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
  SDD_CONFIG: /^openspec\/config\.yaml$/u,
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

// A key of the SDD config whose value is a command an agent runs.
export const SDD_COMMAND_KEY = /^(?:command|\w+_command)$/u

// A word of an argument list no reader can follow to its text, or a doc's
// placeholder: read as a plain word.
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

export const ENV_KEY = 'env'

// A word a shell reads as one, with no quotes round it.
export const PLAIN_WORD = /^[\w./:=@%+,-]+$/u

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
  UNCLASSIFIED:
    'classify its kind, once for every project: for a language that can hold a command, write its reader with its test and add it to `readers` in scripts/verify-no-force.detect.mjs; for a kind that can hold none, add it to `NOT_READ` in scripts/verify-no-force.constant.mjs, by the narrowest pattern that is true, with the reason',
  UNREADABLE:
    'write it as a concrete command the reader parses, or tag an example that is no command as `text`',
  WORKFLOW: 'remove the key and fix the step that fails'
})

// The kinds of tracked file the sweep does not read, each by the narrowest
// pattern that is true and with the reason it holds no command the sweep
// owes a look. Every tracked file is of a kind a reader takes or of one of
// these: a file of neither fails the sweep, so a new kind is classified the
// day it lands. YAML and TOML can hold a command (a compose file, another
// CI's pipeline, a task runner's config), so neither is listed by its
// extension: each such file is listed by its path, and a new one fails until
// it is classified. The gate's notCovered names what a listed kind may still
// hold.
export const NOT_READ = Object.freeze([
  {
    kind: /\.(?:avif|gif|ico|jpe?g|otf|png|ttf|webp|woff2?)$/u,
    why: 'an image or a font: binary data, which nothing runs'
  },
  {
    kind: /\.svg$/u,
    why: 'an image a browser draws: a script in it runs in the browser, never in a shell'
  },
  {
    kind: /\.css$/u,
    why: 'a style sheet a browser applies, which starts nothing'
  },
  {
    kind: /(?:^|\/)(?:LICENSE|[\w.]+-OFL\.txt)$/u,
    why: 'the text of a licence'
  },
  {
    kind: /(?:^|\/)\.gitkeep$/u,
    why: 'an empty file that keeps its folder in git'
  },
  {
    kind: /(?:^|\/)\.gitignore$|^\.prettierignore$/u,
    why: 'a list of paths a tool leaves alone'
  },
  {
    kind: /^\.gitattributes$/u,
    why: 'the attributes of paths: a filter or a diff driver it names runs from the git config, which no tracked file holds'
  },
  {
    kind: /^\.nvmrc$/u,
    why: 'the version of Node the repository runs on'
  },
  {
    kind: /(?:^|\/)\.env\.example$/u,
    why: 'variables for a project to fill in, which nothing runs'
  },
  {
    kind: /^pnpm-lock\.yaml$/u,
    why: 'the versions pnpm resolved, written by pnpm; a script lives in a package.json, which the sweep reads'
  },
  {
    kind: /^pnpm-workspace\.yaml$/u,
    why: "pnpm's workspace settings, its package globs and the dependencies allowed to build; a script lives in a package.json, which the sweep reads"
  },
  {
    kind: /^\.codex\/(?:config|agents\/[\w-]+)\.toml$/u,
    why: 'a Codex projection of .agents/, which agent-harness:projection-check holds equal to its source; the sweep reads the source'
  },
  {
    kind: /^packages\/supabase\/supabase\/config\.toml$/u,
    why: "the settings of the Supabase CLI's local stack: ports, auth and storage, none of which starts a program"
  },
  {
    kind: /\.sql$/u,
    why: 'SQL a database runs, which starts no program unless a statement asks it to (COPY … PROGRAM), and none does today'
  },
  {
    kind: /^docs\/diagrams\/[\w-]+\.html$/u,
    why: 'a diagram `docs:diagrams` renders from the .json beside it, which the sweep reads'
  },
  {
    kind: /^\.claude\/skills\/archify\/assets\/[\w-]+\.html$/u,
    why: "the vendored archify's page template, which a browser renders"
  }
])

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
