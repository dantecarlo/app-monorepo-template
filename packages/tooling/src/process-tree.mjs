// ---------------------------------------------------------------------------
// Ends a child process together with every process it started.
//
// A child spawned with TREE_SPAWN_OPTIONS leads its own process group on
// POSIX, and a negative pid signals the whole group. Windows has no groups
// and delivers no TERM to a native process: `taskkill /T /F` ends the tree at
// once. A plain `child.kill()` reaches the child alone on Windows: a
// grandchild keeps running and keeps the child's pipes open. taskkill
// itself is stopped after 5 s, so ending a tree never hangs its caller.
// ---------------------------------------------------------------------------

import { execFile, execFileSync } from 'node:child_process'
import {
  IGNORED_STDIO,
  KILLER_FORCE_FLAG,
  KILLER_PID_FLAG,
  KILLER_TIMEOUT_MS,
  KILLER_TREE_FLAG,
  NO_SIGNAL,
  PERMISSION_DENIED,
  PROCESS_TREE_KILLER,
  WINDOWS_PLATFORM
} from './process-tree.constant.mjs'

// The spawn options whose children this module can end as a tree.
export { TREE_SPAWN_OPTIONS } from './process-tree.constant.mjs'

// Signal 0 tests whether a process exists without signalling it.
const isRunning = ({ pid }) => {
  try {
    process.kill(pid, NO_SIGNAL)
    return true
  } catch (error) {
    return error.code === PERMISSION_DENIED
  }
}

/**
 * Signals `child` and its descendants; Windows ends them whatever `signal`.
 * On POSIX it signals the child's process group, which holds the descendants
 * only when `child` was spawned with `TREE_SPAWN_OPTIONS`: a child spawned
 * without them receives `signal` alone, and a descendant that left the group
 * is not reached.
 * With `wait`, the call returns once Windows' taskkill has, and the tree has
 * ended; without it, taskkill runs in the background. Either way taskkill is
 * stopped after 5 s. An `exit` handler completes only synchronous work.
 * `platform` is injected by tests.
 *
 * Returns false only when the tree could not be signalled and the child is
 * still running; a child that never started, or already ended, returns true.
 */
export const signalProcessTree = ({
  child,
  platform = process.platform,
  signal,
  wait = false
}) => {
  if (child.pid === undefined) return true
  if (platform === WINDOWS_PLATFORM) {
    const args = [
      KILLER_PID_FLAG,
      String(child.pid),
      KILLER_TREE_FLAG,
      KILLER_FORCE_FLAG
    ]
    if (!wait) {
      execFile(
        PROCESS_TREE_KILLER,
        args,
        { timeout: KILLER_TIMEOUT_MS, windowsHide: true },
        () => {}
      )
      return true
    }
    try {
      execFileSync(PROCESS_TREE_KILLER, args, {
        stdio: IGNORED_STDIO,
        timeout: KILLER_TIMEOUT_MS,
        windowsHide: true
      })
      return true
    } catch {
      // taskkill also fails on a tree that already ended.
      return !isRunning({ pid: child.pid })
    }
  }
  try {
    process.kill(-child.pid, signal)
    return true
  } catch {
    return child.kill(signal) || !isRunning({ pid: child.pid })
  }
}
