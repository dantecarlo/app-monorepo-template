// What a part the hook cannot know (a here-string, a subexpression inside
// a string) reads as, so it never completes an option.
export const UNKNOWN_PART = '\u0000'

export const BLANKS = new Set([' ', '\t', '\r'])

export const SEPARATORS = new Set([';', '|', '&', '\n'])

export const OPENERS = new Set(['(', '{'])

export const CLOSERS = new Set([')', '}'])

export const PREFIXED_OPENERS = new Set(['$', '@'])

export const STREAM = /^[\d*]$/u

export const DIGIT = /^\d$/u

// The characters one command may cost to read, about a second: far more than
// a script typed into a tool call, and far less than the hook's timeout.
export const READ_BUDGET = 2_000_000

export const TOO_LONG = 'a command too long, or nested too deep, to read in time'

// A quoted run, from its quote to the next same quote or the input's end,
// or a parenthesis: what matching a `(` reads, past the quotes inside.
export const PAREN_TOKEN = /(['"])[\s\S]*?(?:\1|$)|[()]/gu

// A single quote doubled inside a single-quoted string: one quote.
export const DOUBLED_SINGLE = "''"
