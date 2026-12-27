// The tokens of a pgTAP file that are not code, read as the Postgres lexer reads them
// (src/backend/parser/scan.l): a `--` comment ends at `\n` or `\r`; `/* */` comments nest;
// a double-quoted identifier doubles its `"`; a string doubles its `'`, and an escape
// string (`E'...'`, the `E` starting a token) also escapes with a backslash; a dollar
// quote's tag is letters, digits, `_` and non-ASCII characters, never starting with a
// digit, and a `$` right after an identifier character belongs to the identifier.
export const LINE_COMMENT = '--'
export const LINE_COMMENT_END = /[\r\n]/
export const BLOCK_COMMENT_OPEN = '/*'
export const BLOCK_COMMENT_CLOSE = '*/'
export const IDENTIFIER_QUOTE = '"'
export const ESCAPE_STRING_PREFIX = /^[Ee]$/
// A string continues past whitespace that holds a newline, `--` comments included before
// and after it, into the next `'`, in the same mode (scan.l `quotecontinue`): from the
// `'` that closes one part to the `'` that opens the next. A comment is read whole, up to
// its line break, so one text matches in one way and a failed match costs its length.
const CONTINUATION =
  /'(?:[ \t\f\v]|--[^\r\n]*(?=[\r\n]))*[\r\n](?:[ \t\f\v\r\n]|--[^\r\n]*(?=[\r\n]))*'/
// A quoted token from its opening quote up to, and without, the quote that closes it: one
// sticky match whatever the token holds, so its length costs no stack. When no quote
// stands where the match ends, the token never closes.
export const QUOTED_IDENTIFIER_BODY = /"[^"]*(?:""[^"]*)*/y
export const STRING_BODY = new RegExp(
  `'[^']*(?:(?:''|${CONTINUATION.source})[^']*)*`,
  'y'
)
export const ESCAPE_STRING_BODY = new RegExp(
  `'[^'\\\\]*(?:(?:''|\\\\[\\s\\S]?|${CONTINUATION.source})[^'\\\\]*)*`,
  'y'
)
export const IDENTIFIER_CHARACTER = /^(?:[A-Za-z0-9_$]|\P{ASCII})$/u
export const DOLLAR_QUOTE_TAG =
  /^\$(?:(?:[A-Za-z_]|\P{ASCII})(?:[A-Za-z0-9_]|\P{ASCII})*)?\$/u
// A `$` before a digit is a positional parameter (`$1`), not a dollar quote.
export const PARAMETER_DIGIT = /^[0-9]$/
export const DOLLAR_SIGN = /\$/g
export const UNCLOSED = -1

// Every character of a token but its line breaks, which both views keep.
export const NOT_LINE_BREAK = /[^\r\n]/g
