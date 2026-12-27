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
