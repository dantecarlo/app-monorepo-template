// ---------------------------------------------------------------------------
// scan — what every reader of the write guard's Bash judgement shares: the
// bounded loop each scanner runs, the error a reader throws on a command it
// cannot read, the body of `$'...'`, and the placeholders an expansion
// leaves in a path.
//
// Ported from Certifipago's .claude/scripts/enforce-agent-writes.mjs.
// ---------------------------------------------------------------------------

import {
  ANSI_ESCAPE,
  ANSI_SIMPLE,
  CONTROL_MASK,
  HEX,
  MAX_CODE_POINT,
  OCTAL
} from './scan.constant.mjs'
export { ANSI_BODY, SAFE, UNKNOWN } from './scan.constant.mjs'

const fromCode = ({ code, whole }) =>
  code > MAX_CODE_POINT ? whole : String.fromCodePoint(code)

/** The text of `$'…'`, its escapes decoded as Bash decodes them. */
export const decodeAnsi = ({ text }) =>
  text.replace(
    ANSI_ESCAPE,
    (whole, simple, octal, hex, short, long, control) => {
      if (simple !== undefined) return ANSI_SIMPLE[simple]
      if (octal !== undefined) {
        return fromCode({ code: Number.parseInt(octal, OCTAL), whole })
      }
      const code = hex ?? short ?? long
      if (code !== undefined) {
        return fromCode({ code: Number.parseInt(code, HEX), whole })
      }
      return String.fromCodePoint(control.codePointAt(0) & CONTROL_MASK)
    }
  )

/**
 * Throws the error of a command the guard cannot read. `deep` marks one
 * past the nesting cap, which would cost more than the hook's timeout;
 * `bashRefuses` one bash raises on a lone line too, so that nothing on the
 * line runs (an unterminated quote or backtick, an unbalanced `)`).
 */
export const unreadable = ({ bashRefuses = false, deep = false, problem }) => {
  throw Object.assign(new Error(problem), {
    bashRefuses,
    deep,
    unreadable: true
  })
}

// Runs `step` until it returns false. Each step consumes at least one
// character, so `bound` steps always suffice: no input can loop the hook
// past its timeout.
export const repeat = ({ bound, step }) => {
  Iterator.from({ next: () => ({ done: false, value: 0 }) })
    .take(bound + 1)
    .some(() => !step())
}
