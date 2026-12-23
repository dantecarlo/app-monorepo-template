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

// The flags of the tree killer: the process id that follows, the whole tree
// below it, and an end the process cannot refuse (the LAW's registered
// exception for this module).
export const KILLER_PID_FLAG = '/pid'
export const KILLER_TREE_FLAG = '/T'
export const KILLER_FORCE_FLAG = '/F'
