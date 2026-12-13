import { resolve } from 'node:path'
export const REPO_ROOT = resolve(import.meta.dirname, '..')

export const TESTS_FOLDER = '__tests__'

export const ROUTE_MARK = '.route'

export const MOCKS_FOLDER = '__mocks__'

export const SHARED_TEST_FOLDER = 'src/test'

export const SOURCE_FOLDER = 'src'

export const ROUTE_FOLDER = 'app'

export const ROUTER_PACKAGE = 'expo-router'

export const ROUTE_PRIVATE_PREFIX = '_'

// The presence check judges the apps' `src/`; packages hold no tracked units
// it requires a test for.
export const PRESENCE_GROUP = 'apps'

export const MANIFEST = 'package.json'

export const TEST_FILE = /^(?<stem>.+)\.test\.(?<ext>[cm]?[jt]sx?)$/u

// Folders never walked: dependencies, caches and build output.
export const IGNORED_DIRS = new Set([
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

// Suffixes of the app units that MUST have a test. Longest first, so
// `.component.tsx` is not read as a generic `.tsx`. A provider's entry is a
// view, tracked as a component is (harness/architecture ARCH-06).
export const TRACKED_SUFFIXES = [
  '.component.tsx',
  '.provider.tsx',
  '.adapter.ts',
  '.helper.ts',
  '.service.ts',
  '.hook.ts'
]

// Documented exemptions from the presence check. Keep this list SMALL and
// justified — every entry is a gap. The `.component.tsx` and `.hook.ts`
// units of an app that declares expo, as scripts/eslint-config.detect.mjs
// reads it, are exempt: their render tests are written where the React
// Native mocks under src/test/ cover them, and nothing yet requires one per
// unit. Its `.service`, `.adapter` and `.helper` units, and every unit of
// any other app, are required.
export const EXEMPT_SUFFIXES = ['.component.tsx', '.hook.ts']

export const FINDING_KIND = Object.freeze({
  beside: 'beside',
  higher: 'higher',
  missing: 'missing',
  nested: 'nested',
  noUnit: 'no-unit',
  outside: 'outside'
})
