export const WINDOWS = 'win32'

export const INIT_PID = 1

// The processes POSIX reparents an orphan to besides pid 1: a user's
// systemd and the init of a WSL session.
export const SUBREAPERS = [/^(?:\S*\/)?systemd\s+--user\b/u, /^\/init\b/u]

export const MS_PER_SECOND = 1000

export const BYTES_PER_MB = 1_048_576

// The interpreters whose script is part of the entry, and their flags that
// take the next argument as their value, run inline code, or name a module.
export const INTERPRETER = /(?:^|\/)(?:node(?:js)?|python[\d.]*w?)(?:\.exe)?$/iu

export const VALUE_FLAGS = new Set([
  '-C',
  '-W',
  '-X',
  '-r',
  '--conditions',
  '--experimental-loader',
  '--import',
  '--loader',
  '--require'
])

export const INLINE_FLAGS = new Set(['-c', '-e', '-p', '--eval', '--print'])

// An inline-code flag with its code attached: `--eval=<code>`,
// `--print=<code>`, or `-c`, `-e` or `-p` run together with it.
export const INLINE_ATTACHED = /^(?:--(?:eval|print)=|-[cep].)/u

export const MODULE_FLAG = '-m'

// node's watch mode: its flags before the script. `--watch=<value>` is
// watch mode whatever its value, and `--watch-path` takes the next argument
// as its value, or its value inline after `=`. A flag that only starts like
// one, `--watch-preserve-output`, starts no watch mode.
export const WATCH_FLAG = /^--watch(?:-path)?(?:=|$)/u

export const WATCH_PATH_FLAG = '--watch-path'

// One argument of a command line: a double-quoted run, or a run of
// anything but whitespace.
export const ARGUMENT = /"([^"]*)"|(\S+)/gu

export const KEPT = Object.freeze({
  AGELESS: 'a process in it has a start time the listing cannot read',
  ANCESTRY: 'it holds the reaper or one of its ancestors',
  SPARED: 'it holds a process the contract spares',
  WATCH: 'a process in it runs in watch mode',
  YOUNG: 'a process in it is younger than the grace period'
})
