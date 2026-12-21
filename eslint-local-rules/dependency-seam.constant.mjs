export const DEPENDENCY_REGISTRY_FILE =
  '.agents/contracts/dependencies.json'

export const SEAM_ALLOWLIST_FILE = 'eslint-dependency-seam-allowlist.json'

// The entry every Node builtin resolves to.
export const BUILTIN_ENTRY = 'node:*'

export const CATEGORY = Object.freeze({
  BUILD: 'build',
  CORE: 'core',
  INFRA: 'infra',
  PEER: 'peer',
  UI: 'ui',
  VENDOR: 'vendor',
  VENDOR_PACKAGE: 'vendor-package'
})

export const TYPES = Object.freeze({ ANYWHERE: 'anywhere', SEAM: 'seam' })

export const SEAM_FINDING = Object.freeze({
  OUTSIDE_SEAM: 'outsideSeam',
  UNREGISTERED: 'unregistered'
})

// The workspaces the rule governs, by pattern: every app and every package.
export const SCOPE_RE = /^(?:apps|packages)\/[^/]+\/./u

// Specifiers that name a file of the project, never a package: relative and
// absolute paths, the app alias, package subpath imports (`#src/`).
export const LOCAL_PREFIXES = ['./', '../', '/', '@/', '~/', '#']

export const LOCAL_EXACT = new Set(['.', '..'])

export const TESTS_FOLDER = '__tests__'

export const TEST_FILE_RE = /^(?<stem>.+)\.(?:test|spec)\.(?<ext>[cm]?[jt]sx?)$/u

export const ROUTE_MARK = '.route'

export const ROUTE_PRIVATE_PREFIX = '_'

export const UNIT_EXTENSIONS = ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs']

// The `vi` helpers whose first argument names a module.
export const VI_MODULE_HELPERS = new Set([
  'doMock',
  'doUnmock',
  'importActual',
  'importMock',
  'mock',
  'unmock'
])
