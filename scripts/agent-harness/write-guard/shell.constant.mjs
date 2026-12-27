import { LEVEL } from './target.constant.mjs'
import { TARGET_KIND } from './paths.constant.mjs'
export const MAX_WRAPPERS = 8

export const WRAPPERS = {
  builtin: [],
  busybox: [],
  caffeinate: [],
  chronic: [],
  command: [],
  env: ['-u', '-C', '--unset', '--chdir'],
  exec: ['-a'],
  ionice: ['-c', '-n'],
  nice: ['-n'],
  nohup: [],
  stdbuf: ['-i', '-o', '-e'],
  sudo: ['-u', '-g'],
  time: [],
  timeout: ['-s', '-k', '--signal', '--kill-after'],
  watch: ['-n', '--interval'],
  toybox: [],
  winpty: []
}

export const BRACES = /\{[^}]*\}/g

export const FIND_NAMES = /^-i?name$/u

export const FIND_PATHS = /^-i?(?:path|wholename)$/u

export const TRAILING_SLASHES = /\/+$/u

export const BACKSLASHES = /\\/gu

export const WILDCARDS = /[*?[]/gu

export const FIND_EXEC = /^-(?:exec|execdir|ok|okdir)$/u

export const FIND_EXEC_ENDS = new Set([';', '+'])

export const FD_VALUED = [
  '--base-directory',
  '--batch-size',
  '--changed-before',
  '--changed-within',
  '--color',
  '--exact-depth',
  '--exclude',
  '--extension',
  '--ignore-file',
  '--max-depth',
  '--max-results',
  '--min-depth',
  '--owner',
  '--path-separator',
  '--search-path',
  '--size',
  '--threads',
  '--type',
  '-E',
  '-S',
  '-c',
  '-d',
  '-e',
  '-j',
  '-o',
  '-t'
]

export const FD_EXEC = new Set(['-x', '--exec', '-X', '--exec-batch'])

export const XARGS_VALUED =
  /^-[nPLsdEa]$|^--(?:max-args|max-procs|delimiter|arg-file)$/

export const RANK = { [LEVEL.ask]: 2, [LEVEL.deny]: 3, [LEVEL.opaque]: 1 }

export const SEPARATOR = '/'

export const PARENT = '..'

export const SCRATCH_KINDS = [TARGET_KIND.scratch, TARGET_KIND.sink]

export const GIT_VALUED = new Set([
  '--config-env',
  '--git-dir',
  '--namespace',
  '--work-tree',
  '-c'
])

export const COMMIT_VALUED = [
  '--author',
  '--cleanup',
  '--date',
  '--file',
  '--fixup',
  '--message',
  '--squash',
  '--template',
  '-C',
  '-F',
  '-c',
  '-m',
  '-t'
]

export const LOOP_ITEMS_JUDGED = 32

export const ASSIGNMENT = /^([A-Za-z_]\w*)\+?=/

export const DECLARATIONS = new Set([
  'declare',
  'export',
  'local',
  'readonly',
  'typeset'
])

export const READERS = new Set(['mapfile', 'read', 'readarray'])

export const READ_VALUED = ['-p', '-d', '-n', '-N', '-t', '-u', '-a', '-C', '-c']

export const SPLIT_OPENER =
  "a line continuation splits `$(`, `$'`, `$((` or `<<`; write the opener on one line"

export const SHAPE_WORDS = 3

/** The shells whose `-c` text, or stdin, is a command of its own. */
export const SHELLS = new Set(['bash', 'dash', 'fish', 'ksh', 'sh', 'zsh'])

/** A shell's option cluster that holds `-c` (`-c`, `-lc`, `-xc`). */
export const COMMAND_FLAG = /^-[a-zA-Z]*c[a-zA-Z]*$/u

// The programs that apply a `*** Begin Patch` patch, from their argument or
// from stdin: Codex CLI puts them on its shell's path.
export const PATCH_PROGRAMS = new Set(['apply_patch', 'applypatch'])

// What every line of a patch that is not file text begins with.
export const PATCH_MARK = '***'

export const NPX = new Set(['bunx', 'npx', 'pnpx'])

export const CODE_FLAG = /^-[^-]*[eE]$/u

// The calls of perl and ruby code that write a file or start a process:
// for perl also File::Copy's copy and move, and `$^I`, which edits the
// files it reads in place.
export const WRITING_CODE = {
  perl: /\bopen\w*\s*\(?[^;)]*?['"][^'"]*(?:>|\+<|\|)|\b(?:chmod|chown|copy|exec|link|mkdir|move|rename|rmdir|symlink|sysopen|system|truncate|unlink|utime)\b|\$\^I|\bqx\b|`/u,
  ruby: /\b(?:File|IO)\.(?:binwrite|chmod|delete|link|new|open|popen|rename|symlink|truncate|unlink|write)\b|\bFileUtils\b|\bDir\.(?:delete|mkdir|rmdir|unlink)\b|\b(?:exec|spawn|system)\b|%x|`/u
}

// The programs programVerdict judges, whatever it finds of them.
export const JUDGED = new Set([
  ...PATCH_PROGRAMS,
  'cmd',
  'codegraph',
  'eval',
  'gh',
  'perl',
  'pnpm',
  'powershell',
  'pwsh',
  'ruby'
])
