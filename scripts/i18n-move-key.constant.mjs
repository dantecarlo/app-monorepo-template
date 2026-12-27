// ---------------------------------------------------------------------------
// What scripts/i18n-move-key.mjs reads and writes (harness/literals LIT-23).
// ---------------------------------------------------------------------------

export const TOOL_ID = 'i18n-move-key'

// The two paths a move takes, and how a catalog is written back: two spaces
// of indent, one line ending after the last brace.
export const MOVE_ARGUMENTS = 2
export const CATALOG_INDENT = 2
export const LINE_FEED = '\n'
export const CARRIAGE_RETURN_LINE_FEED = '\r\n'

// A segment a member chain can spell, `en.items.title`.
export const IDENTIFIER_SEGMENT = /^[A-Za-z_$][\w$]*$/u

// A key path the gate counts as a use when a string names it: two segments
// or more, as verify-i18n-keys' KEY_TEXT reads one.
export const MIN_KEY_SEGMENTS = 2

export const USAGE = 'usage: pnpm i18n:move-key <from> <to> [--root <directory>]'
