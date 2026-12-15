import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

export const DEFAULT_WHERE = 'local'

export const DETACHED = 'HEAD'

export const MAX_BUFFER = 64 * 1024 * 1024

export const STATUS_ARGS = Object.freeze([
  'status',
  '--porcelain=v1',
  '-z',
  '--untracked-files=all'
])
