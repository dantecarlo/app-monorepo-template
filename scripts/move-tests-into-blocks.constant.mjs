import { resolve } from 'node:path'
import { FINDING_KIND } from './verify-tests.mjs'
export const REPO_ROOT = resolve(import.meta.dirname, '..')

export const ID = 'move-tests-into-blocks'

export const CITATION_ROOTS = ['openspec/specs', 'docs']

export const CITATION_EXTENSION = '.md'

export const IGNORED_DIRS = new Set(['.git', 'node_modules'])

export const TSCONFIG = 'tsconfig.json'

export const ALIAS_KEY = '@/*'

export const ALIAS_PREFIX = '@/'

export const ALIAS_WILDCARD = '/*'

export const WORKSPACE_DEPTH = 2

export const MOVABLE_KINDS = new Set([
  FINDING_KIND.beside,
  FINDING_KIND.higher,
  FINDING_KIND.noUnit
])

// A quoted relative specifier in a module position: after `from` or a bare
// `import`, or as the first argument of `import()`, `require()`,
// `require.resolve()` and the Vitest and Jest module helpers, a type argument
// (`vi.importActual<typeof import('./x')>('./x')`) included.
export const SPECIFIER =
  /(?<=(?:\bfrom|\bimport|\brequire(?:\.resolve)?|\b(?:vi|jest)\.(?:mock|doMock|unmock|doUnmock|importActual|importMock|requireActual)(?:<[^;\n]*>)?)\s*\(?\s*)(?<quote>['"])(?<specifier>\.{1,2}\/[^'"\n]*)\k<quote>/gu

// A path built from the test's own folder, which a move silently re-points.
export const SELF_RELATIVE =
  /\bimport\.meta\.(?:dirname|filename|url)\b|\b__dirname\b|\b__filename\b/u
