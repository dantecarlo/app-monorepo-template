import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const middlewarePath = 'apps/web/src/middleware.ts'

export const nextConfigPath = 'apps/web/next.config.ts'

export const sentryFiles = [
  'apps/web/sentry.client.config.ts',
  'apps/web/sentry.server.config.ts'
]

export const WEB_APP_DIR = 'apps/web'

export const checkIds = ['39', '40', '41', '42', '46']
