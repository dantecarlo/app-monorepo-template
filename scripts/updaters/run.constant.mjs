import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

export const DEFAULT_WHERE = 'local'

// What a run counts of each updater; one that failed after its check found it
// out of date counts as both.
export const COUNT = Object.freeze({
  current: 'current',
  failed: 'failed',
  outdated: 'outdated',
  skipped: 'skipped'
})

export const DETACHED = 'HEAD'

export const MAX_BUFFER = 64 * 1024 * 1024

export const STATUS_ARGS = Object.freeze([
  'status',
  '--porcelain=v1',
  '-z',
  '--untracked-files=all'
])
