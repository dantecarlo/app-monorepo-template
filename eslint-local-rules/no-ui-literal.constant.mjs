// ---------------------------------------------------------------------------
// The messages of local/no-ui-literal (harness/literals LIT-14, LIT-22).
// ---------------------------------------------------------------------------

export const CONTRACT_MESSAGE_ID = 'contract'
export const UI_LITERAL_MESSAGE_ID = 'uiLiteral'

export const UI_LITERAL_MESSAGES = Object.freeze({
  [CONTRACT_MESSAGE_ID]:
    'The literals contract does not hold, so no copy is judged: {{findings}}. Fix the contract (harness/literals LIT-27).',
  [UI_LITERAL_MESSAGE_ID]:
    'User-facing literal "{{text}}": add it to every catalog of `{{catalogs}}` under the key of the block that owns it, and read it through `{{hook}}` with `t({ key })` (code-standards §15).'
})
