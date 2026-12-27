// ---------------------------------------------------------------------------
// The messages of local/no-magic-value (harness/literals LIT-22): one per kind
// of refused literal, each naming the fix and the file it goes to.
// ---------------------------------------------------------------------------

import { LITERAL_KIND } from './literal.constant.mjs'

export const CONTRACT_MESSAGE_ID = 'contract'

// The suggestion of the one constant that holds the value (LIT-23).
export const SUGGESTION_MESSAGE_ID = 'use-constant'

// No hand-over entry: every literal stays the family's (LIT-29).
export const NO_HAND_OVER = Object.freeze([])

const MOVE = 'name it in `{{destination}}` and import it, or reuse the constant that already holds it (code-standards §7)'

export const KIND_FIXES = Object.freeze({
  [CONTRACT_MESSAGE_ID]:
    'The literals contract does not hold, so no literal is judged: {{findings}}. Fix the contract (harness/literals LIT-27).',
  [LITERAL_KIND.ARRAY_ELEMENT]: `'{{value}}' is an element of a list written in place: name the list, ${MOVE}.`,
  [LITERAL_KIND.CALL_ARGUMENT]: `'{{value}}' is a value passed in place: ${MOVE}.`,
  [LITERAL_KIND.CLASS_STRING]:
    "'{{value}}' is a class string outside a style file: move it to `{{destination}}` and read it from there (code-standards §22).",
  [LITERAL_KIND.COMPARISON]:
    "'{{value}}' is compared in place: compare with the member of the enum or `as const` object that names it, in `{{destination}}` (code-standards §7).",
  [LITERAL_KIND.CONDITIONAL_OR_CONCAT]: `'{{value}}' is a value chosen or joined in place: ${MOVE}.`,
  [LITERAL_KIND.CSS_VALUE]:
    "'{{value}}' is a style value outside a style file: move it to `{{destination}}`, or read a token of the token source (code-standards §22).",
  [LITERAL_KIND.DEFAULT_VALUE]: `'{{value}}' is a default written in place: ${MOVE}.`,
  [LITERAL_KIND.ELEMENT_ACCESS_KEY]: `'{{value}}' is a key read in place: ${MOVE}.`,
  [LITERAL_KIND.ENV_VAR_OR_CAPS_KEY]:
    "'{{value}}' is the name of a setting read in place: read a public one (EXPO_PUBLIC_, NEXT_PUBLIC_) with dot access, `process.env.NAME`, which its bundler inlines and a constant key would not; name any other in the constant file of the seam that reads it, `{{destination}}`, and import it (code-standards §7).",
  [LITERAL_KIND.ERROR_CODE]:
    "'{{value}}' is an error code written in place: name it in the domain's constant file, `{{destination}}`, or the core package's errors (code-standards §7).",
  [LITERAL_KIND.ERROR_MESSAGE]: `'{{value}}' is an error message written in place: ${MOVE}.`,
  [LITERAL_KIND.EVENT_NAME]: `'{{value}}' is an event name written in place: ${MOVE}.`,
  [LITERAL_KIND.HTTP_HEADER_OR_METHOD]: `'{{value}}' is a header or method written in place: ${MOVE}.`,
  [LITERAL_KIND.I18N_KEY_UNTYPED]:
    "'{{value}}' reads as a catalog key outside the translator: pass it to the seam's `t({ key })`, or type it by `TranslationKeyType` in `{{destination}}` (code-standards §15).",
  [LITERAL_KIND.JSX_PROP]:
    "'{{value}}' is a prop value written in place: pass the member of the rendered block's exported constant object, or name it in `{{destination}}` (code-standards §7).",
  [LITERAL_KIND.JSX_TEXT]:
    "'{{value}}' is a glyph written in JSX: name it in `{{destination}}` and render the constant (code-standards §7).",
  [LITERAL_KIND.LOCAL_CONST]: `'{{value}}' is a value a function names for itself: ${MOVE}.`,
  [LITERAL_KIND.LOG_MESSAGE]: `'{{value}}' is a log message written in place: ${MOVE}.`,
  [LITERAL_KIND.MODULE_CONST]: `'{{value}}' is a module value outside a constant file: ${MOVE}.`,
  [LITERAL_KIND.NUMBER]: `{{value}} is a magic number: ${MOVE}.`,
  [LITERAL_KIND.OBJECT_VALUE]: `'{{value}}' is a value written into an object in place: ${MOVE}.`,
  [LITERAL_KIND.OTHER]: `'{{value}}' is a value written in place: ${MOVE}.`,
  [LITERAL_KIND.QUOTED_KEY]: `'{{value}}' is a quoted key: name the key, ${MOVE}.`,
  [LITERAL_KIND.RETURN_VALUE]: `'{{value}}' is a value returned in place: name it, or the builder of its format, ${MOVE}.`,
  [LITERAL_KIND.ROUTE_PATH]:
    "'{{value}}' is a route path written in place: name it in the routes' home the literals contract gives, else `{{destination}}`, and import it (code-standards §7).",
  [LITERAL_KIND.RUNTIME_VALUE_IN_TYPE_FILE]:
    "'{{value}}' is a value in a type file, which holds types only: move the value to `{{destination}}` and keep only its type here (code-standards §3.1).",
  [LITERAL_KIND.SEPARATOR]: `'{{value}}' is a separator, a format: name it, ${MOVE}.`,
  [LITERAL_KIND.STORAGE_KEY]: `'{{value}}' is a storage key written in place: name it in the storage seam's constant file, ${MOVE}.`,
  [LITERAL_KIND.SWITCH_CASE]:
    "'{{value}}' is switched on in place: switch on the member of the enum or `as const` object that names it, in `{{destination}}` (code-standards §7).",
  [LITERAL_KIND.TAGGED_TEMPLATE]: `'{{value}}' is the text of a tagged template written in place: ${MOVE}.`,
  [LITERAL_KIND.TYPE_LITERAL_OUTSIDE_TYPE_FILE]:
    "'{{value}}' is a literal type written inline: name the type in `{{destination}}` and import it with `import type` (code-standards §3.1).",
  [LITERAL_KIND.URL]: `'{{value}}' is a URL written in place: read it from the seam's settings, or ${MOVE}.`,
  [SUGGESTION_MESSAGE_ID]: 'Use `{{name}}` from `{{file}}`, which holds this value.'
})
