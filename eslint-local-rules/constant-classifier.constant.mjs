// ---------------------------------------------------------------------------
// What the constant classifier reads (harness/lint-rules LINT-06, LINT-07).
// ---------------------------------------------------------------------------

export const VERDICT = Object.freeze({
  CONSTANT: 'constant',
  FUNCTION: 'function',
  RUNTIME: 'runtime'
})

// Wrappers read through to the value they hold.
export const TRANSPARENT_TYPES = new Set([
  'ChainExpression',
  'ParenthesizedExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion'
])

export const FUNCTION_TYPES = new Set([
  'ArrowFunctionExpression',
  'ClassExpression',
  'FunctionExpression'
])

// Calls whose result is the same fixed data as their arguments: a freeze, a
// serialization, and the path builders of the owner's decision 7 (a path
// built from constants and import.meta.url).
export const PURE_CALLS = new Set([
  'JSON.stringify',
  'Object.freeze',
  'String.raw',
  'dirname',
  'fileURLToPath',
  'join',
  'path.dirname',
  'path.join',
  'path.resolve',
  'resolve'
])

// Constructors whose instance is fixed data when every argument is one: a
// literal Set or Map (the owner, 2026-12-05 09:01), a URL and a RegExp.
export const PURE_CONSTRUCTORS = new Set(['Map', 'RegExp', 'Set', 'URL'])

// Globals whose members are fixed values.
export const CONSTANT_GLOBALS = new Set(['Math', 'Number'])

export const CONSTANT_IDENTIFIERS = new Set(['Infinity', 'NaN', 'undefined'])

// An import from one of these modules brings a constant: a constant file, or
// an enum of a type file.
export const CONSTANT_MODULE = /\.(?:constant|style)(?:\.[cm]?[jt]s)?$/u

// An import of a JSON module brings data read at build time, a fixed value
// (the owner, 2026-12-13 11:29).
export const JSON_MODULE = /\.json$/u

// The methods that change the value they are called on: a binding called
// through one is state, never a constant (the owner's decision 6).
export const MUTATING_METHODS = new Set([
  'add',
  'clear',
  'copyWithin',
  'delete',
  'fill',
  'pop',
  'push',
  'reverse',
  'set',
  'shift',
  'sort',
  'splice',
  'unshift'
])

// The AST keys that point back up or at a position, never at a child.
export const NON_CHILD_KEYS = new Set([
  'comments',
  'loc',
  'parent',
  'range',
  'tokens'
])

export const ALL_CAPS = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/u

export const ENUM_NAME = /Enum$/u

// camelCase or PascalCase, the two spellings of behaviour (LINT-07): a
// function, a service, a component, a class. A name in neither, such as the
// font asset `Inter_400Regular`, says nothing of what it holds.
export const BEHAVIOUR_NAME = /^[A-Za-z][A-Za-z0-9]*$/u
