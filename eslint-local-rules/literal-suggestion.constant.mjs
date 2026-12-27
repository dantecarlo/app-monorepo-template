// ---------------------------------------------------------------------------
// Constants of ./literal-suggestion.detect.mjs (harness/literals LIT-23).
// ---------------------------------------------------------------------------

// A barrel's re-export from a constant module: the block's public constants.
export const CONSTANT_MODULE = /\.constant$/u

// The source root of an app or a package, at the start of a repository path,
// and which of the two it is.
export const SOURCE_ROOT = /^(?<root>(?<kind>apps|packages)\/[^/]+\/src)(?:\/|$)/u

// The kind of source root whose files import by `@/`.
export const APPS = 'apps'

// A source file's extension: the end of a path an import may name, of a file
// a folder's listing holds, and of what a specifier drops.
export const SOURCE_EXTENSION = /\.(?:m?[jt]sx?)$/u

// The files an import of `base` may name, in the order TypeScript tries them.
export const IMPORT_CANDIDATES = ['.ts', '.tsx', '/index.ts', '/index.tsx']

// The barrel of a block's folder.
export const BARREL_FILES = ['index.ts', 'index.tsx']

// A tag that names a component, not a host element.
export const COMPONENT_TAG = /^[A-Z]/u

// An object key that a member access may name.
export const IDENTIFIER_NAME = /^[A-Za-z_$][\w$]*$/u

// The wrappers around a constant's value that keep it a value.
export const VALUE_WRAPPERS = new Set([
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression'
])

// The parents under which a literal cannot become a reference.
export const NO_REFERENCE_PARENTS = new Set([
  'ExportAllDeclaration',
  'ExportNamedDeclaration',
  'ImportDeclaration',
  'ImportExpression',
  'TSEnumMember',
  'TSExternalModuleReference',
  'TSLiteralType'
])

// A minus that makes a negative number of its literal.
export const MINUS = '-'

// The parents whose non-computed key a reference must enter in brackets.
export const KEYED_PARENTS = new Set(['MethodDefinition', 'Property', 'PropertyDefinition'])

// The definition an import gives a name.
export const IMPORT_BINDING = 'ImportBinding'
