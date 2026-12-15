export const BANNED_TYPE_NODE_TYPES = new Set([
  'TSEnumDeclaration',
  'TSInterfaceDeclaration',
  'TSTypeAliasDeclaration'
])

// SCREAMING_SNAKE_CASE. Matches FOO, FOO_BAR, MAX_RETRY_2, _PRIVATE; rejects
// camelCase (useFoo) and PascalCase (MyComponent).
export const SCREAMING_SNAKE_RE = /^_?[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/
