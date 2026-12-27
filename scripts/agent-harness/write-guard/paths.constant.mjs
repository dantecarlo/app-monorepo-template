export const TARGET_KIND = Object.freeze({
  outside: 'outside',
  repo: 'repo',
  scratch: 'scratch',
  sink: 'sink'
})

export const SINK = /^(?:\/dev\/(?:null|stdout|stderr|tty|fd\/\d+)|nul|con)$/iu

export const GIT_BASH_DRIVE = /^\/([a-zA-Z])(?=\/|$)/u

export const DRIVE = /^([a-zA-Z]):/u

export const DRIVE_PATH = /^[a-zA-Z]:(?:\/|$)/u

export const DRIVE_ROOT = /^[a-z]:\/$/u

export const DRIVE_RELATIVE = /^[a-zA-Z]:(?!\/)/u

export const DEVICE_UNC = /^\/\/[?.]\/unc\//iu

export const DEVICE = /^\/\/[?.]\//u

export const UNC = /^\/\/([^/]+)\/([^/]+)/u

export const DRIVE_SHARE = /^([a-zA-Z])\$$/u

export const SHORT_NAME = /^[^.~]{1,6}~\d{1,6}(?:\.[^.]{1,3})?$/u

export const ABSOLUTE = /^(?:\/|[a-zA-Z]:)/u

export const SEPARATOR = '/'

export const UNC_HEAD = '//'

export const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]']

// Win32 drops the dots and spaces that end a segment (`AGENTS.md.` opens
// `AGENTS.md`), so they are dropped here too; `.` and `..` are kept.
export const TRAILING_DOTS_AND_SPACES = /[. ]+$/u

export const DOT_SEGMENTS = ['.', '..']

export const DEADLINE_PROBLEM =
  'the command is too large to judge before the hook deadline'

export const SCRATCH_VARIABLES = ['TEMP', 'TMP', 'TMPDIR']

export const POSIX_SCRATCH = '/tmp'

// The most wildcard segments a glob may hold for the live host to expand
// it; `**` is never expanded, so a glob cannot walk the disk.
export const MAX_GLOB_SEGMENTS = 2

export const WILDCARD = /[*?[]/u

// The platform Node names Windows by.
export const WINDOWS_PLATFORM = 'win32'
