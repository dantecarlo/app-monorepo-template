export const DATA_STATE_FINDING = Object.freeze({
  DROPPED: 'dataStateDropped',
  FLAGS: 'dataStateFlags'
})

// The layers whose blocks draw or hand on a data state, their folders read
// from this repository's layer contract: the containers and ui blocks under
// components/, the screens, the templates and the providers.
export const JUDGED_LAYERS = ['containers', 'screens', 'templates', 'providers']

// The renderer of a data state: it draws the state rather than handing it on.
export const RENDERER_RE = /^apps\/[^/]+\/src\/components\/ui\/AsyncBoundary\//u

export const FLAG_NAMES = new Set(['isEmpty', 'isError', 'isLoading'])

export const MAX_FLAGS = 1

export const DATA_STATE_TYPE = 'DataStateType'

export const CONTRACTS_FOLDER = 'packages/ui-contracts/src'

export const SOURCE_RE = /\.tsx?$/u

export const JSX_RE = /\.tsx$/u

export const TESTS_FOLDER = '__tests__'

export const MISSING_DIRECTORY = 'ENOENT'

// The utility types that keep a type's keys, and those that filter them.
export const KEY_PRESERVING = new Set([
  'NonNullable',
  'Partial',
  'Readonly',
  'Required'
])

export const KEY_FILTERS = Object.freeze({ Omit: false, Pick: true })

export const FUNCTION_TYPES = new Set([
  'ArrowFunctionExpression',
  'FunctionDeclaration',
  'FunctionExpression'
])

export const EMPTY = Object.freeze({ bases: [], members: new Set() })
