import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const PACKAGE_FILE = 'package.json'

export const MANIFEST_FILE = 'template.manifest.json'

export const REFUSED = 1

export const MILLISECONDS_PER_SECOND = 1000

export const SECONDS_DIGITS = 1

export const LIST_COLUMNS = [
  'stage',
  'id',
  'capability',
  'profile',
  'cost',
  'command'
]
