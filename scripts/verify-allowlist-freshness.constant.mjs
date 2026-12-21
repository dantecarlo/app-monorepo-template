import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const SOURCE_FOLDER = 'src'

export const SKIPPED_DIRS = new Set(['node_modules', '.expo', '.next'])


export const FINDING_KIND = Object.freeze({
  duplicate: 'duplicate',
  malformed: 'malformed',
  stale: 'stale',
  unlisted: 'unlisted'
})
