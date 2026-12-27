// ---------------------------------------------------------------------------
// The messages of local/no-ui-literal (harness/literals LIT-14, LIT-22).
// ---------------------------------------------------------------------------

export const CONTRACT_MESSAGE_ID = 'contract'
export const UI_LITERAL_MESSAGE_ID = 'uiLiteral'

export const UI_LITERAL_MESSAGES = Object.freeze({
  [CONTRACT_MESSAGE_ID]:
    'The literals contract does not hold, so no copy is judged: {{findings}}. Fix the contract (harness/literals LIT-27).',
  [UI_LITERAL_MESSAGE_ID]:
    'User-facing literal "{{text}}": add it to every catalog of `{{catalogs}}` {{where}}, and read it through `{{hook}}` with `t({ key })` (code-standards §15).'
})

// Where in the catalogs the text goes (LIT-15, LIT-22): under the key path of
// the block that owns the file, or, for a file no block owns, the block that
// renders it or a shared root.
export const KEY_PLACE = Object.freeze({
  OWNED: 'as `{{owner}}.<name>`, under the key path of the block that owns it',
  UNOWNED: 'under the key path of the block that renders it, or a shared root ({{roots}})'
})

// How the shared roots read in that place.
export const ROOT_SEPARATOR = ', '
