export const ARCHITECTURE_CONTRACT_FILE =
  '.agents/contracts/architecture.json'

export const APPS_DIR = 'apps'

export const SRC_DIR = 'src'

// Folders no source tree holds: build output and installed packages.
export const IGNORED_DIRS = new Set([
  '.expo',
  '.next',
  '.turbo',
  'coverage',
  'dist',
  'node_modules'
])

// Every layer the import list `*` stands for.
export const ANY_LAYER = '*'

export const OWN_SCOPE = Object.freeze({
  ANY: 'any',
  BLOCK: 'block',
  NONE: 'none'
})

export const CASING = Object.freeze({
  KEBAB: 'kebab-case',
  PASCAL: 'PascalCase'
})

export const CASING_PATTERN = Object.freeze({
  [CASING.KEBAB]: /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u,
  [CASING.PASCAL]: /^[A-Z][A-Za-z0-9]*$/u
})

// The barrel every block may hold.
export const BARREL_FILE = 'index.ts'

// The folder every unit may keep its tests in.
export const TESTS_FOLDER = '__tests__'

export const NAME_TOKEN = '{Name}'

// What a `helper` key of the contract names: the block in camelCase, and the
// hook a helper sits beside.
export const CAMEL_NAME_TOKEN = '{name}'

export const HOOK_NAME_TOKEN = '{useName}'

export const HELPER_SUFFIX = '.helper.ts'

export const HOOK_SUFFIX = '.hook.ts'

export const TREE_RULE = Object.freeze({
  CHILD: 'child-folder-not-allowed',
  FILE: 'file-outside-contract',
  FOLDER: 'folder-outside-contract',
  SUFFIX: 'suffix-not-allowed'
})

export const LAYER_FINDING = Object.freeze({
  LAYER: 'layerImport',
  OWN: 'ownLayerImport',
  UNKNOWN: 'unknownLayerImport'
})

export const ALIAS_PREFIX = '@/'

// `{ app, srcPath }` of a repository path under an app's src/, or null.
export const APP_SRC_RE = /^(?<app>apps\/[^/]+)\/src\/(?<srcPath>.+)$/u
