import { resolve, join } from 'node:path'
export const REPO_ROOT = resolve(import.meta.dirname, '..')

export const ESLINT_CONFIG = join(REPO_ROOT, 'eslint.config.mjs')

export const SOURCE_FILE = /\.[cm]?[jt]sx?$/u

// Folders never walked: dependencies, caches and build output.
export const SKIPPED_DIRS = new Set([
  '.expo',
  '.next',
  '.turbo',
  '.vercel',
  'android',
  'build',
  'coverage',
  'dist',
  'dist-web',
  'ios',
  'node_modules',
  'out'
])
