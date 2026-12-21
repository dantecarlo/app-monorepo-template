import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { NOT_ON_NPM } from './mcp-docs.detect.mjs'
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const REGISTRY = 'https://registry.npmjs.org'

// A full packument (it holds every publish time) runs to megabytes for a
// package that publishes often, such as shadcn.
export const REQUEST_TIMEOUT_MS = 60_000

export const DATE_LENGTH = 10

export const EXIT_FAILED = 1

export const EXIT_OUTDATED = 2

export const EXIT_PASSED = 0

export const JSON_INDENT = 2

export const UPDATER_ID = 'mcp-docs'

export const MODE = Object.freeze({ check: 'check', update: 'update' })

export const STATUS = Object.freeze({
  current: 'current',
  failed: 'failed',
  outdated: 'outdated',
  updated: 'updated'
})

export const CHANGE = Object.freeze({
  failed: 'failed',
  new: 'new',
  notOnNpm: NOT_ON_NPM,
  released: 'released',
  unchanged: 'unchanged'
})

// pnpm's minimumReleaseAge: a release younger than this is never pinned.
export const RELEASE_AGE_MINUTES = 1_440

export const MS_PER_MINUTE = 60_000

export const RELEASE_AGE_MS = RELEASE_AGE_MINUTES * MS_PER_MINUTE

export const STABLE = /^\d+\.\d+\.\d+$/u

export const CURRENT_DIR = /^\.\//u
