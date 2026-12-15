import { readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
export const HELD_AT_MOST_MS = 3_600_000

export const GUARD_SUFFIX = '.guard'

export const ENCODING = 'utf8'

export const EXISTS = 'EEXIST'

export const GONE = 'ENOENT'

export const NO_SUCH_PROCESS = 'ESRCH'

// On Windows an open of a file another run is deleting fails with EPERM, as
// that run releases its lock, and so does one whose permissions deny it; on
// POSIX a denied read fails with EACCES.
export const BEING_DELETED = 'EPERM'

export const DENIED = 'EACCES'

export const UNREADABLE_CODES = new Set([BEING_DELETED, DENIED])

export const LEADING_PID = /^(\d+)(?:\n|$)/u

export const NODE_FS = Object.freeze({ readFileSync, rmSync, statSync, writeFileSync })
