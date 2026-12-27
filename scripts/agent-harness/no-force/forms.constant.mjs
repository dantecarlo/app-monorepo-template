/** The languages a command is read in. */
export const LANGUAGE = Object.freeze({
  bash: 'bash',
  powershell: 'powershell'
})

export const LONG_FORCE = /^--?force(?:-[^\s=:]*)?(?:[=:](?<value>[\s\S]*))?$/iu

export const LONG_OPTION =
  /^(?<dashes>--?)(?<name>[^\s=:]+)(?:[=:](?<value>[\s\S]*))?$/u

export const OFF_VALUE = /^\$?false$/iu

export const LONG_SKIP = /^--no-verify(?:=[\s\S]*)?$/iu

export const DOUBLE_DASH = '--'

export const SINGLE_DASH = '-'

// The refused long options an abbreviation stands for, from the shortest
// prefix read as one; `oneDash` also reads PowerShell's `-Fo`.
export const ABBREVIATED = Object.freeze([
  { from: 'fo', name: 'force', oneDash: true },
  { from: 'no-v', name: 'no-verify', oneDash: false }
])

export const HUSKY_OFF = 'HUSKY=0'

export const POWERSHELL_HUSKY_OFF = /^\$(?:env:HUSKY|\{env:HUSKY\})=0$/iu

export const ENV_ITEM = /^env:[\\/]?HUSKY$/iu

export const ITEM_SETTERS = new Set(['new-item', 'ni', 'set-item', 'si'])

export const OFF_TEXT = '0'

export const SET_VARIABLE = /\]::SetEnvironmentVariable$/iu

export const HUSKY_CALL = /^HUSKY,0(?:,|$)/iu

export const ASSIGNMENT = /^[A-Za-z_]\w*\+?=/u

export const DECLARATIONS = new Set([
  'declare',
  'export',
  'local',
  'readonly',
  'typeset'
])

export const TASKKILL = 'taskkill'

export const TASKKILL_FORCE = /^(?:\/{1,2}|-)f$/iu

export const GIT = 'git'

export const GIT_CONFIG = 'config'

export const GIT_GREP = 'grep'

export const END_OF_OPTIONS = '--'

// The runners whose first `--` forwards what follows as options.
export const FORWARDING = new Set([
  'bun',
  'bunx',
  'npm',
  'npx',
  'pnpm',
  'pnpx',
  'yarn'
])

export const SHORT_CLUSTER = /^-[^-]/u

export const NOT_READ = new Set([
  '[',
  '[[',
  'echo',
  'grep',
  'printf',
  'rg',
  'select-string',
  'sls',
  'test',
  'write',
  'write-host',
  'write-output'
])

// git's own options before the subcommand that take the next word.
export const GIT_GLOBAL_VALUED = new Set([
  '-C',
  '-c',
  '--config-env',
  '--git-dir',
  '--namespace',
  '--super-prefix',
  '--work-tree'
])

export const CONFIG_SETTING = '-c'

export const CONFIG_ENV = '--config-env'

export const HOOKS_PATH = /^core\.hookspath(?:=|$)/iu

export const HOOKS_KEY = /^core\.hookspath$/iu

export const CORE_SECTION = /^core$/iu

// `git config`: the options that take the next word, the ones that only
// read, the ones that write the key they name, and the ones that write a
// whole section; and the same verbs as subcommands (`git config set`).
export const CONFIG_VALUED = new Set([
  '--blob',
  '--comment',
  '--default',
  '--file',
  '--type',
  '--url',
  '--value',
  '-f'
])

export const CONFIG_READS = new Set([
  '--get',
  '--get-all',
  '--get-color',
  '--get-colorbool',
  '--get-regexp',
  '--get-urlmatch',
  '--list',
  '-l',
  'get',
  'list'
])

export const CONFIG_KEY_WRITES = new Set([
  '--add',
  '--replace-all',
  '--unset',
  '--unset-all',
  'set',
  'unset'
])

export const CONFIG_SECTION_WRITES = new Set([
  '--remove-section',
  '--rename-section',
  'remove-section',
  'rename-section'
])

export const CONFIG_VERBS = new Set([
  'edit',
  'get',
  'list',
  'remove-section',
  'rename-section',
  'set',
  'unset'
])

// Per subcommand: the short letters that force or skip, the short letters
// that take a value, the long options that take the next word, and the
// long options that force.
export const GIT_SHORT = Object.freeze({
  add: { force: 'f' },
  branch: { force: 'fDMC', valued: 'u' },
  checkout: { force: 'fB', valued: 'b' },
  clean: { force: 'f', longValued: ['--exclude'], valued: 'e' },
  commit: {
    force: 'n',
    longValued: [
      '--author',
      '--date',
      '--file',
      '--fixup',
      '--message',
      '--reedit-message',
      '--reuse-message',
      '--squash',
      '--template',
      '--trailer'
    ],
    valued: 'CFcmt'
  },
  fetch: { force: 'f', longValued: ['--server-option'], valued: 'jo' },
  mv: { force: 'f' },
  push: { force: 'f', longValued: ['--push-option'], valued: 'o' },
  rm: { force: 'f' },
  switch: { force: 'fC', long: ['--discard-changes'], valued: 'c' },
  tag: {
    force: 'f',
    longValued: ['--file', '--local-user', '--message'],
    valued: 'Fmu'
  },
  worktree: { force: 'f', longValued: ['--reason'], valued: 'bB' }
})

// Programs other than git whose short letters force, read as git's are.
export const PROGRAM_SHORT = Object.freeze({ rm: { force: 'f' } })
