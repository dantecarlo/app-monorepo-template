import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const OWN_ROOT = resolve(HERE, '..', '..', '..')

export const LABEL = 'reap'

export const OPTIONS = ['--dry-run', '--json', '--kill', '--quiet']

export const USAGE = 'use --dry-run (the default), --kill, --json or --quiet'

export const EXIT = Object.freeze({ FAILED: 1, OK: 0 })

export const MS_PER_SECOND = 1000

export const SECONDS = Object.freeze({ day: 86_400, hour: 3600, minute: 60 })

export const MIN_TIMEOUT_MS = 1

export const CHANGED = 'its pid no longer names the process it planned to end'
