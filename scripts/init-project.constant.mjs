import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const TEMPLATE_SLUG = 'app-monorepo-template'

export const TEMPLATE_NAMESPACE = '@app/'

export const TEMPLATE_BUNDLE = 'com.app.template'

export const IGNORED_DIRS = new Set([
  '.expo',
  '.git',
  '.next',
  '.turbo',
  'coverage',
  'dist',
  'node_modules'
])

// They hold the template's tokens on purpose: this script replaces them,
// check-identity reports any that is left, and the test of this script tells
// the template's tree from a derived one by them.
export const KEPT_FILES = new Set([
  'scripts/check-identity.constant.mjs',
  'scripts/check-identity.mjs',
  'scripts/init-project.constant.mjs',
  'scripts/init-project.mjs',
  'scripts/init-project.test.mjs',
  'scripts/template-identity.constant.mjs',
  'scripts/template-identity.mjs'
])

export const TEXT_EXTENSIONS = new Set([
  '.cjs',
  '.js',
  '.json',
  '.md',
  '.mjs',
  '.ts',
  '.tsx'
])

// root package.json
export const ROOT_PKG_PATH = 'package.json'

// apps/mobile/app.json
export const APP_JSON_PATH = 'apps/mobile/app.json'

// The write guard's policy, its `approvals` value, and what /init sets it to.
export const WRITE_GUARD_POLICY_PATH = '.agents/contracts/write-guard.json'

export const APPROVALS_VALUE = /("approvals"\s*:\s*)"(?:[^"\\]|\\.)*"/u

export const APPROVALS_STABLE = 'stable'

// packages/i18n catalogs — rewrite the canonical `app.name` display name in
// every locale so it stays in sync with app.json expo.name (and, via APP_NAME,
// the web metadata.title). Only the value is touched; all other keys are left
// intact so catalog parity is preserved.
export const I18N_LOCALE_PATHS = [
  'packages/i18n/src/locales/en.json',
  'packages/i18n/src/locales/es.json'
]

// tsconfig.base.json — rename '@app/*' path key
export const TSCONFIG_PATH = 'tsconfig.base.json'

// turbo.json — rename @app/ task keys
export const TURBO_PATH = 'turbo.json'

// .agents/harness.config.json — the identity block names the project. Each
// value is replaced in place, so every other block, every $comment and the
// line endings stay byte for byte. The repository is the bare name: init
// knows no owner, and the project writes owner/name there later.
export const HARNESS_CONFIG_PATH = '.agents/harness.config.json'

