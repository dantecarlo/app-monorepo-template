import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const MIDDLEWARE_PATH = 'apps/web/src/middleware.ts'

export const NEXT_CONFIG_PATH = 'apps/web/next.config.ts'

// The file that starts Sentry in each runtime of a next app: the browser, the
// edge and Node.
export const SENTRY_FILES = [
  'apps/web/sentry.client.config.ts',
  'apps/web/sentry.edge.config.ts',
  'apps/web/sentry.server.config.ts'
]

export const SENTRY_WEB_PACKAGE = '@sentry/nextjs'

export const APPS_ROOT = 'apps'

export const WORKSPACE_ROOTS = [APPS_ROOT, 'packages']

// A source file that may start a client, and the tests and test doubles that
// may not be read as one.
export const CLIENT_SOURCE = /(?<!\.d)\.[cm]?[jt]sx?$/

export const TEST_PATH =
  /(^|\/)(__tests__|__mocks__|src\/test)\/|\.(test|spec)\.[cm]?[jt]sx?$/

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
