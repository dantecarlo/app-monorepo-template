export const NEWLINE = '\n'

export const SPLIT_OPENER = 'a line continuation splits an opener'

// The characters the prefixes tried may hold in all, about a second of
// parsing: a 1,000-line command cut by an early unclosed quote fits.
export const PARSE_BUDGET = 20_000_000

export const TOO_LONG =
  'a command too long to read past a line bash cannot parse'
