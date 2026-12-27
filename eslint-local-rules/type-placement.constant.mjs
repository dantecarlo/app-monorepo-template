// A file that holds types: a type file, or a declaration file
// (harness/lint-rules LINT-08).
export const TYPE_FILE = /\.type\.ts$|\.d\.[cm]?ts$/u

export const KIND_BY_TYPE = Object.freeze({
  TSEnumDeclaration: 'enum',
  TSInterfaceDeclaration: 'interface',
  TSTypeAliasDeclaration: 'type'
})
