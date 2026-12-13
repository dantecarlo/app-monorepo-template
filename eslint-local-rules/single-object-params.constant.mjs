// ---------------------------------------------------------------------------
// The shapes whose callee dictates a callback's positional parameters
// (harness/lint-rules LINT-09): the language's own methods and globals, and
// the test functions of node:test and Vitest. A callback handed to anything
// else a package exports is judged by place and type instead.
// ---------------------------------------------------------------------------

export const DICTATING_METHODS = new Set([
  'addEventListener',
  'addListener',
  'catch',
  'every',
  'filter',
  'finally',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'flatMap',
  'forEach',
  'from',
  'fromAsync',
  'map',
  'off',
  'on',
  'once',
  'prependListener',
  'reduce',
  'reduceRight',
  'removeEventListener',
  'removeListener',
  'replace',
  'replaceAll',
  'some',
  'sort',
  'then',
  'toSorted',
  'write'
])

export const DICTATING_FUNCTIONS = new Set([
  'after',
  'afterAll',
  'afterEach',
  'before',
  'beforeAll',
  'beforeEach',
  'describe',
  'it',
  'queueMicrotask',
  'requestAnimationFrame',
  'setImmediate',
  'setInterval',
  'setTimeout',
  'suite',
  'test'
])

export const DICTATING_CONSTRUCTORS = new Set([
  'IntersectionObserver',
  'MutationObserver',
  'Promise',
  'Proxy',
  'ResizeObserver'
])

// Wrappers a value is read through to the place it stands in.
export const TRANSPARENT = new Set([
  'ChainExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression'
])

export const FUNCTION_TYPES = new Set([
  'ArrowFunctionExpression',
  'FunctionDeclaration',
  'FunctionExpression'
])

// A JSDoc type that names a package: `@type {import('eslint').Rule.RuleModule}`.
export const JSDOC_PACKAGE_TYPE = /@type\s*\{\s*import\(\s*['"](?<source>[^'"]+)['"]\s*\)/u

export const RELATIVE_SOURCE = /^(?:\.|@\/|#src\/)/u

// A vendor stand-in: a module the test runner loads in place of a package
// (an app's src/test/mocks/, a __mocks__ folder), whose every signature and
// export name is the vendor's (the owner's option B: vendor mocks).
export const VENDOR_STAND_IN = /(?:^|\/)(?:src\/test\/mocks|__mocks__)\//u
