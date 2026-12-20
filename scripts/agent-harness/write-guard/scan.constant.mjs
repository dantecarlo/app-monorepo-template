// A path segment whose text is unknown but holds no slash and no `..`: a
// loop item, `$$`, `$(date +%s)`, the name `mktemp` picks.
export const SAFE = '\u0001'

// Text that could be anything, so a path holding it cannot be judged.
export const UNKNOWN = '\u0002'

// The body of `$'...'`, from just after its opening quote.
export const ANSI_BODY = /((?:[^'\\]|\\[\s\S])*)'/y

export const ANSI_SIMPLE = {
  '"': '"',
  "'": "'",
  '?': '?',
  E: '\u001b',
  '\\': '\\',
  a: '\u0007',
  b: '\b',
  e: '\u001b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
  v: '\v'
}

export const ANSI_ESCAPE =
  /\\(?:([abeEfnrtv\\'"?])|([0-7]{1,3})|x([0-9a-fA-F]{1,2})|u([0-9a-fA-F]{1,4})|U([0-9a-fA-F]{1,8})|c(.))/gsu

export const HEX = 16

export const OCTAL = 8

export const MAX_CODE_POINT = 0x10ffff

export const CONTROL_MASK = 0x1f

// The steps in one block of `repeat`: a block of blocks of blocks holds more
// than a string has characters.
export const STEP_BLOCK = 1024
