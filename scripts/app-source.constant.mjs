export const ALIAS_PREFIX = '@/'

export const SOURCE_DIR = 'src'

export const MODULE_SUFFIXES = [
  '',
  '.ts',
  '.tsx',
  '.mts',
  '.js',
  '.jsx',
  '.mjs',
  '/index.ts',
  '/index.tsx',
  '/index.js'
]

// The alias a package reaches its own `src/` by.
export const PACKAGE_ALIAS_PREFIX = '#src/'

// The folder of a workspace, at the start of a path of the repository.
export const WORKSPACE_PATH = /^(?:apps|packages)\/[^/]+/u

// A package named by its scope, with the subpath it is imported by.
export const PACKAGE_SPECIFIER =
  /^(?<name>@[^/]+\/(?<folder>[^/]+))(?:\/(?<subpath>.+))?$/u

// The conditions of a package's `exports` that lead to code, in order.
export const EXPORT_CONDITIONS = ['import', 'default']

// How `importsOf` names what a namespace import takes.
export const NAMESPACE_EXPORT = '*'

export const FREEZE_CALL = 'Object.freeze'
