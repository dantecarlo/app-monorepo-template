/** How many levels of commands inside commands the hook reads. */
export const MAX_NESTING = 16

export const TOO_DEEP = {
  unreadable: `commands nested deeper than ${MAX_NESTING} levels`
}

// What a part the hook cannot know (a variable, a substitution) reads as,
// so it never completes an option.
export const UNKNOWN_PART = '\u0000'

export const OR = '||'

export const PIPES = new Set(['|', '|&'])

export const SUCCEEDS = new Set([':', 'true'])

// The builtins that leave with the status they are given: `exit 0` and
// `return 0` report success whatever failed before them.
export const LEAVES = new Set(['exit', 'return'])

export const SUCCESS = /^0+$/u
