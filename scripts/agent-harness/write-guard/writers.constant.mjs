import { ACTOR_KIND } from './policy.constant.mjs'

export const VAR_ASSIGNMENT = /^[A-Za-z_]\w*=/u

export const AWK_INPLACE = /^inplace(?:\.awk)?$/u

export const YQ_EVAL = new Set(['e', 'eval', 'ea', 'eval-all'])

// openssl reads `-out FILE`, `--out FILE`, `-out=FILE` and `--out=FILE`
// alike, and its other outputs the same way: `-keyout`, `-certout`,
// `-reqout`, `-respout`, `-sess_out` and the folder `-outdir`.
export const OPENSSL_OUTPUT =
  /^--?(?:certout|keyout|out|outdir|reqout|respout|sess_out)(?:=(.*))?$/su

export const TRAILING_SEPARATORS = /[\\/]+$/u

export const LAST_SEGMENT = /^.*[\\/]/su

export const BACKSLASHES = /\\/gu

export const WILDCARDS = /[*?[]/gu

export const FOLDER_NAMES = new Set(['.', '..'])

// An SDD change folder, by its path inside its checkout and the dated name
// openspec/README.md gives one: never a `.git` or a file beside the changes.
export const CHANGE_FOLDER =
  /^openspec\/changes\/(?<change>\d{4}-\d{2}-\d{2}-[a-z0-9-]+)$/u

// The archive move is a source and a destination, with no option: `-T`,
// `-t` and `--exchange` each make it another command.
export const ARCHIVE_OPERANDS = 2

// Who may make it unasked. A read-only and a surface agent are held as they
// are for every write.
export const ARCHIVING_ACTORS = new Set([ACTOR_KIND.main, ACTOR_KIND.writer])

// What makes a source pour its contents into the folder: a last segment of
// `.` or `..` for cp, mv and install, and also a final separator for rsync.
export const POURS = Object.freeze({
  dots: /(?:^|[\\/])\.{1,2}[\\/]*$/u,
  dotsOrSeparator: /(?:^|[\\/])\.{1,2}[\\/]*$|[\\/]$/u,
  never: /(?!)/u
})

export const NO_TARGET_DIRECTORY = {
  long: ['--no-target-directory'],
  short: ['T']
}

// `host:path` and `user@host:path` name another machine; `C:\` is a drive.
export const REMOTE = /^[^/\\]+:/u

export const DRIVE = /^[a-zA-Z]:[\\/]/u

export const GIT_READS = new Set([
  'annotate',
  'blame',
  'cat-file',
  'check-attr',
  'check-ignore',
  'check-ref-format',
  'cherry',
  'count-objects',
  'describe',
  'diff-files',
  'diff-index',
  'diff-tree',
  'difftool',
  'fetch',
  'for-each-ref',
  'fsck',
  'grep',
  'hash-object',
  'help',
  'log',
  'ls-files',
  'ls-remote',
  'ls-tree',
  'merge-base',
  'merge-tree',
  'name-rev',
  'range-diff',
  'rev-list',
  'rev-parse',
  'shortlog',
  'show',
  'show-branch',
  'show-ref',
  'status',
  'var',
  'verify-commit',
  'verify-tag',
  'version',
  'whatchanged'
])

// These write only the file they are told to, which gitFileTargets judges.
export const GIT_FILE_WRITERS = new Set(['archive', 'diff', 'format-patch'])

export const SUBCOMMAND_READS = {
  bisect: ['log', 'view', 'visualize'],
  bundle: ['create', 'verify', 'list-heads'],
  notes: ['list', 'show'],
  'sparse-checkout': ['list'],
  stash: ['list', 'show'],
  submodule: ['status', 'summary'],
  worktree: ['list']
}

export const BRANCH_LISTING =
  /^(?:-[alrv]+|--(?:list|all|remotes|contains|no-contains|merged|no-merged|points-at|show-current|format|sort|column|verbose)(?:=.*)?)$/

export const BRANCH_WRITING =
  /^(?:-[dDmMcCfu]|--(?:delete|move|copy|force|set-upstream-to|unset-upstream|edit-description|track)(?:=.*)?)$/

export const TAG_WRITING = /^-[dafsum]$|^--(?:delete|annotate|force|sign|message)/

export const TAG_LISTING = /^-[lnv]|^--(?:list|contains|merged|points-at|verify)/

export const CONFIG_READING =
  /^--(?:get|list|show-origin|get-all|get-regexp|get-urlmatch|get-color)|^-l$/

export const CONFIG_WRITING =
  /^--(?:unset|add|replace-all|rename-section|remove-section|edit)|^-e$/

// The config options whose value is the next argument, so it is not read
// as a key or a value.
export const CONFIG_VALUED = [
  '--blob',
  '--comment',
  '--default',
  '--file',
  '--type',
  '-f'
]

// The subcommands whose `-o` or `--output` names the one file they write.
export const OUTPUT_WRITERS = new Set([
  'archive',
  'diff',
  'diff-files',
  'diff-index',
  'diff-tree',
  'log',
  'range-diff',
  'show',
  'whatchanged'
])

// The options of the tree writers that take the next argument, so that
// value is not read as a pathspec.
export const TREE_VALUED = [
  '-b',
  '-B',
  '--orphan',
  '-s',
  '--source',
  '--conflict',
  '--pathspec-from-file',
  '-e',
  '--exclude'
]

// The flags that keep a tree writer to the index, so it rewrites no file.
export const INDEX_ONLY = {
  restore: ['--staged', '-S'],
  rm: ['--cached']
}

export const WORKTREE_TOO = ['--worktree', '-W']

export const TREE_WRITERS = new Set(['checkout', 'clean', 'mv', 'restore', 'rm'])

// The git subcommand that moves a file or a folder.
export const GIT_MOVE = 'mv'

export const CLONE_VALUED = [
  '--branch',
  '--bundle-uri',
  '--config',
  '--depth',
  '--filter',
  '--jobs',
  '--origin',
  '--ref-format',
  '--reference',
  '--reference-if-able',
  '--separate-git-dir',
  '--server-option',
  '--shallow-exclude',
  '--shallow-since',
  '--template',
  '--upload-pack',
  '-b',
  '-c',
  '-j',
  '-o',
  '-u'
]

export const INIT_VALUED = [
  '--initial-branch',
  '--object-format',
  '--ref-format',
  '--separate-git-dir',
  '--template',
  '-b'
]

export const GIT_SUFFIX = /\.git$/u

// The subcommands that rewrite working-tree files, with the flags that keep
// one to the index or to a dry run.
export const TREE_REWRITERS = new Set([
  'am',
  'apply',
  'checkout',
  'checkout-index',
  'cherry-pick',
  'clean',
  'merge',
  'mv',
  'pull',
  'read-tree',
  'rebase',
  'reset',
  'restore',
  'revert',
  'rm',
  'sparse-checkout',
  'stash',
  'submodule',
  'switch'
])

export const TREE_ONLY_WITH = { reset: ['--hard', '--merge', '--keep'] }

export const TREE_NEVER_WITH = {
  apply: ['--cached', '--check', '--numstat', '--stat', '--summary']
}

export const URL_TAIL = /[?#].*$/su

export const URL_HEAD = /^[a-z][a-z0-9+.-]*:\/\/[^/]*/iu

// One perl switch of a bundle: `-0` and `-l` take digits (`-0777`), `-C`
// a number; `-i` takes the rest as a backup extension and `-e`, `-M`, `-x`
// and friends the rest as their value; every other letter stands alone.
export const PERL_SWITCH =
  /0[xX][0-9a-fA-F]*|0[0-7]*|l[0-7]*|C\d*|[ieEMmIxFdD].*|./gs

export const TAR_VALUED = 'bCfFgHIKLNTVX'

export const TAR_LONG_VALUED = [
  '--directory',
  '--exclude',
  '--exclude-from',
  '--file',
  '--files-from',
  '--format',
  '--group',
  '--mode',
  '--mtime',
  '--newer',
  '--owner',
  '--transform',
  '--use-compress-program'
]

export const TAR_CREATE = ['c', 'r', 'u']

export const TAR_CREATE_LONG = ['--append', '--create', '--update']

export const CURL_SHORT = 'oDcbdHXuAeEFKmTwxyYzrCUQtP'

export const CURL_LONG = [
  '--config',
  '--connect-timeout',
  '--cookie',
  '--cookie-jar',
  '--data',
  '--data-binary',
  '--data-raw',
  '--dump-header',
  '--form',
  '--header',
  '--max-time',
  '--output',
  '--output-dir',
  '--proxy',
  '--referer',
  '--request',
  '--retry',
  '--user',
  '--user-agent'
]

export const WGET_SHORT = 'aABDeiIlOoPQRtTUwX'

export const WGET_LONG = [
  '--accept',
  '--append-output',
  '--base',
  '--directory-prefix',
  '--domains',
  '--execute',
  '--header',
  '--input-file',
  '--level',
  '--output-document',
  '--output-file',
  '--reject',
  '--timeout',
  '--tries',
  '--user-agent',
  '--wait'
]

export const WGET_INDEX = 'index.html'

export const UNZIP_LISTS = /^-[a-zA-Z]*[ltpvZc]/u

export const UNZIP_FOLDER = 'd'

export const UNZIP_PASSWORD = 'P'

// The commands a surface agent is held to; the rest is its workflow.
export const SURFACE_WRITERS = new Set([
  'cp',
  'ln',
  'mkdir',
  'mv',
  'perl',
  'rm',
  'rmdir',
  'sd',
  'sed',
  'tee',
  'touch',
  'unlink'
])

export const PACKAGE_MANAGERS = new Set([
  'bun',
  'bunx',
  'corepack',
  'npm',
  'npx',
  'pip',
  'pip3',
  'pnpx',
  'poetry',
  'uv',
  'yarn'
])

export const PNPM_SKIPPED = new Set([
  '--aggregate-output',
  '--if-present',
  '--parallel',
  '--recursive',
  '--silent',
  '--stream',
  '--workspace-root',
  '-r',
  '-s',
  '-w'
])

export const PNPM_VALUED = new Set([
  '--dir',
  '--filter',
  '--reporter',
  '-C',
  '-F'
])

export const PNPM_SCRIPTS = new Set([
  'knip',
  'lint',
  'test',
  'typecheck',
  'validate'
])

export const PNPM_READS = new Set([
  'audit',
  'list',
  'ls',
  'outdated',
  'view',
  'why'
])

export const PNPM_META = new Set(['--help', '--version', '-v', 'help'])

export const CODEGRAPH_READS = new Set([
  'affected',
  'callees',
  'callers',
  'explore',
  'files',
  'impact',
  'node',
  'query',
  'status',
  'sync'
])

export const JS_TOOLS = new Set(['eslint', 'prettier', 'tsc', 'vitest'])

export const FIXING = new Set(['--fix', '--write', '-w', '-u', '--update'])

export const SNAPSHOT_UPDATES = new Set(['-u', '--update', '--update-snapshots'])

// The flags a JS tool writes a report file with.
export const REPORT_FLAGS = ['-o', '--output-file', '--outputFile']

export const TOOL_ADVICE =
  'Read-only forms: pnpm verify:*, pnpm <name>:test, pnpm <name>:check, ' +
  'pnpm test, lint, typecheck, knip, validate, view, ls, audit; pnpm exec ' +
  'vitest run, eslint, prettier --check, tsc --noEmit.'
