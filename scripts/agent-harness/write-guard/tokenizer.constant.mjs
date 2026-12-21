// `case` at the start of a command, after any keyword that may precede it.
export const CASE_START =
  /(?:(?:then|do|else|elif|\{|!|time)[ \t]+)*case(?=[ \t\n])/y

export const CASE_IN = /in(?=[\s;]|$)/y

export const CASE_ARM_END = /;;&|;;|;&/y

export const CASE_WORD = { parts: [{ lit: 'case', quoted: false }], raw: 'case' }

export const KEYWORDS = new Set([
  '!',
  '{',
  '}',
  'coproc',
  'do',
  'done',
  'elif',
  'else',
  'esac',
  'fi',
  'if',
  'then',
  'time',
  'until',
  'while'
])

// How many words past itself a keyword looks: `coproc NAME {`.
export const KEYWORD_REACH = 2

export const FUNCTION = 'function'

export const COPROC = 'coproc'

export const GROUP_OPEN = '{'

export const TIME = 'time'

export const TIME_POSIX = '-p'

export const ARITHMETIC_COMMAND = '(('

export const FOR = 'for'

export const CONDITION_OPEN = '[['

export const CONDITION_CLOSE = ']]'

export const REGEX_MATCH = '=~'

export const CONDITION_OPERATORS = new Set(['&&', '||'])

export const CONDITION_SINGLES = new Set(['(', ')', '<', '>'])

// The text before `(` that opens an extended glob: `!( @( *( +( ?(`.
export const EXTGLOB_OPENER = /[!@*+?]$/u

export const WORD_END = /[\s;&|<>()]/

// The name and `=` (or `+=`) before the `(` of an array assignment.
export const ARRAY_ASSIGNMENT = /^[A-Za-z_]\w*\+?=$/

// What separates the elements of an array: blanks and newlines.
export const ARRAY_BLANKS = /(?:\s|\\\n)*/y

export const BLANKS = /(?:[ \t\r]|\\\n)*/y

export const PLAIN_WORD = /[^\s;&|<>()\\'"$`]+/y

export const PLAIN_DOUBLE = /[^"\\$`]+/y

export const REDIRECT = /(\d*)(&>>|&>|>>|>\||>&|<<<|<<-|<<|<>|<&|>|<)/y

export const DUP_TARGET = /(?:\d+|-)(?=[\s;&|)]|$)/y

export const ARITHMETIC_OPEN = '$(('

export const MAX_NESTING = 32

export const BRACED =
  /^([A-Za-z_]\w*|\d+|[@*#?$!-])(?:(:?[-=+?]|%%?|##?|\/\/?|\^\^?|,,?|:)([\s\S]*))?$/

// A token of double-quoted text as `substitutes` reads it: a backslash and
// what it escapes, a backtick, a `$` with the `(` that may follow it, or a
// run of anything else.
export const QUOTED_TOKEN = /\\[\s\S]?|`|\$\(?|[^\\`$]+/gu

// What opens a command substitution.
export const SUBSTITUTION_OPEN = '$('
