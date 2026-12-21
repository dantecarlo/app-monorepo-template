export const SCRATCH_VARIABLES = new Set(['TEMP', 'TMP', 'TMPDIR'])

export const SAFE_PARAMETERS = new Set([
  '!',
  '#',
  '$',
  '?',
  'BASHPID',
  'EPOCHREALTIME',
  'EPOCHSECONDS',
  'LINENO',
  'PPID',
  'RANDOM',
  'SECONDS',
  'UID'
])

// The device a process substitution hands its command.
export const PROCESS_DEVICE = '/dev/fd/63'

export const GLOB_SPECIAL = /[*?[\\]/gu

export const NUL = '\u0000'
