export const INNER_HTML = 'dangerouslySetInnerHTML'

export const ALL_CAPS = /^[A-Z][A-Z\d]*(?:_[A-Z\d]+)*$/u

export const ENUM_NAME = /^[A-Z][A-Za-z\d]*Enum$/u

export const JOIN = 'join'

export const STRINGIFY = 'stringify'

export const JSON_GLOBAL = 'JSON'

export const CONST_KIND = 'const'

export const DELETE = 'delete'

export const TYPE_WRAPPERS = new Set([
  'ChainExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion'
])

export const CONTAINERS = new Set(['ArrayExpression', 'ObjectExpression'])

export const PAIRS = new Set(['BinaryExpression', 'LogicalExpression'])

export const DEFINITION = {
  enum: 'TSEnumName',
  import: 'ImportBinding',
  type: 'Type',
  variable: 'Variable'
}

export const NAMESPACE_IMPORT = 'ImportNamespaceSpecifier'
