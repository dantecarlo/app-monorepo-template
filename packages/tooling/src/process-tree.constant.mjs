export const WINDOWS_PLATFORM = 'win32'

export const PROCESS_TREE_KILLER = 'taskkill'

export const NO_SIGNAL = 0

export const PERMISSION_DENIED = 'EPERM'

export const KILLER_TIMEOUT_MS = 5000

/** Spread into `spawn` options for a child whose tree may need ending. */
export const TREE_SPAWN_OPTIONS = Object.freeze({
  detached: process.platform !== WINDOWS_PLATFORM
})

// A tree killer's output is not read.
export const IGNORED_STDIO = 'ignore'
