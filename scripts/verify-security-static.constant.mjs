import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const MIDDLEWARE_PATH = 'apps/web/src/middleware.ts'

export const NEXT_CONFIG_PATH = 'apps/web/next.config.ts'

export const SENTRY_FILES = [
  'apps/web/sentry.client.config.ts',
  'apps/web/sentry.server.config.ts'
]

export const WEB_APP_DIR = 'apps/web'

// Folders never walked: dependencies, caches and build output.
export const SKIPPED_DIRS = [
  'node_modules',
  '.next',
  '.turbo',
  'dist',
  'coverage'
]

export const PUBLIC_PREFIXES = ['NEXT_PUBLIC_', 'EXPO_PUBLIC_']

export const CHECK_IDS = ['39', '40', '41', '42', '46']
