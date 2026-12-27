import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const PASCAL_CASE_RE = /^[A-Z][A-Za-z0-9]*$/u

export const SERVICES_DIR = 'services'

export const IGNORED_DIRS = new Set([
  '.next',
  '.turbo',
  'node_modules',
  'dist',
  'coverage'
])
