export const MAX_BRACE_WORDS = 256

export const NUMBERS = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/u

export const LETTERS = /^([a-zA-Z])\.\.([a-zA-Z])(?:\.\.(-?\d+))?$/u

export const ZERO_PADDED = /^-?0\d/u

// A brace or a comma: what reading a group's depth and items looks at.
export const BRACE_TOKEN = /[{},]/gu

export const OPEN_BRACE = /\{/gu

// What stands between the ends of a sequence.
export const RANGE = '..'
