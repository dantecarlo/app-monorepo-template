// ---------------------------------------------------------------------------
// Constants of ./colour-tokens.detect.mjs (harness/literals LIT-22, LIT-23).
// ---------------------------------------------------------------------------

// A group of colour tokens: a module-scope const of the token source named
// `<GROUP>_COLORS`. An exported one is theme-invariant; an unexported one
// holds one theme's colours, the theme its name gives.
export const COLOUR_GROUP = /^(?<group>[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*)_COLORS$/u

// A hand-written source file of the token source, not a type file or a test.
export const TOKEN_SOURCE_FILE = /^(?!.*\.(?:type|test)\.)[^/]+\.(?:m?[jt]sx?)$/u

// What two spellings of one colour may differ by: letter case and spaces.
export const COLOUR_SPACE = /\s+/gu

// A capital letter of a camelCase key, and how a utility's name joins keys.
export const CAPITAL = /[A-Z]/gu
export const UTILITY_SEPARATOR = '-'
export const PATH_SEPARATOR = '.'

// How the fix of a raw colour's message reads (local/style-token-values).
export const RAW_COLOUR_FIX = Object.freeze({
  NONE: 'no colour token holds it: add one to `{{tokenSource}}`, then read it',
  ONE: 'read the token that holds it instead: {{tokens}}',
  SEVERAL: 'read one of the tokens that hold it instead: {{tokens}}',
  // The fix when the literals contract does not hold and no token is read.
  UNREAD: 'read a colour token of the token source instead'
})

// How a token reads in that fix: an exported group's by its path; a theme's
// by its utility and the themes that hold the value.
export const TOKEN_NAME = Object.freeze({
  EXPORTED: '`{{path}}`',
  THEMED: 'the `{{utility}}` colour (`bg-{{utility}}`, `text-{{utility}}`), which holds it in the {{themes}} theme{{plural}}'
})

// The manifest that names the token source's package, and what dirname
// returns past a repository path's first folder.
export const PACKAGE_MANIFEST = 'package.json'
export const PARENT_OF_ROOT = '.'

export const LIST_SEPARATOR = ' or '
export const THEME_SEPARATOR = ' and '
export const THEMES_PLURAL = 's'
