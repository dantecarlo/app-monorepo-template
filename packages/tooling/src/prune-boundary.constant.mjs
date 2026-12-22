export const SOURCE_FILE = /\.(?:[cm]?[jt]sx?)$/u

export const IMPORT_SPECIFIER =
  /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)(['"])([^'"\n]+)\1/gu

export const WORKSPACE_ROOT = /^(?<root>(?:apps|packages)\/[^/]+)\//u

export const RESOLVED_EXTENSIONS = [
  '',
  '.ts',
  '.tsx',
  '.mts',
  '.js',
  '.jsx',
  '.mjs'
]

export const INDEX_FILES = ['/index.ts', '/index.tsx', '/index.js']

export const APP_ALIAS = '@/'

export const PACKAGE_ALIAS = '#src/'

export const SOURCE_FOLDER = 'src'

export const EXPO_CONFIG = 'app.json'

export const EXPO_PLUGINS_PATH = 'expo.plugins'

export const REGISTRY_FILE = '.agents/contracts/dependencies.json'

export const WORKSPACE_MANIFEST =
  /^(?:(?:apps|packages)\/[^/]+\/)?package\.json$/u

export const WORKSPACE_FILE = /^(?:apps|packages)\//u

export const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies'
]

export const BUILTIN_ENTRY = 'node:*'

export const CORE_OWNER = 'core'

export const SCOPE_MARK = '@'

export const PATH_SEPARATOR = '/'

export const SCOPED_NAME_PARTS = 2

export const RELATIVE_PATH_LITERAL = /(['"`])(\.{1,2}\/[^'"`\n$]+)\1/gu

export const LIVING_SPEC = /^openspec\/specs\/.+\/spec\.md$/u

export const BACKTICKED = /`(?<path>[^`\n]+)`/gu

export const LINE_SUFFIX = /:\d+(?:-\d+)?$/u

export const ENV_EXAMPLE = '.env.example'

export const ENV_KEY_LINE = /^(?<key>[A-Z][A-Z0-9_]*)=/u

export const ENV_READ =
  /\bprocess\.env(?:\.(?<dotted>[A-Z][A-Z0-9_]*)\b|\[\s*['"](?<quoted>[A-Z][A-Z0-9_]*)['"]\s*\])/gu

// The prefixes of a specifier that names a file relative to its own.
export const RELATIVE_PREFIXES = ['./', '../']

export const LINE_BREAK = '\n'

// The separator between the parts of a removal key and of a seam finding.
export const WORD_SEPARATOR = ' '

// The verbs of a capability's onAbsent actions this module reads.
export const ACTION_VERB = Object.freeze({
  PATCH_JSON: 'patch-json',
  REMOVE: 'remove',
  REMOVE_DEP: 'remove-dep'
})

// The op of a patch-json action that sets a value.
export const PATCH_OP_SET = 'set'

// The owner a seam glob of the registry's testInfrastructure list reports.
export const TEST_INFRASTRUCTURE_OWNER = 'testInfrastructure'

// The kind of each leak findPruneLeaks reports.
export const LEAK_KIND = Object.freeze({
  ENV: 'env',
  IMPORT: 'import',
  PATH: 'path',
  PLUGIN: 'plugin',
  PLUGIN_DRIFT: 'plugin-drift',
  REGISTRY_SEAM: 'registry-seam',
  REGISTRY_STALE: 'registry-stale',
  REGISTRY_UNREGISTERED: 'registry-unregistered',
  SPEC: 'spec'
})

// The error of a prune asked for a capability the manifest does not declare.
export const noCapabilityError = ({ capabilityId }) =>
  `prune-boundary: the manifest declares no capability "${capabilityId}"`
