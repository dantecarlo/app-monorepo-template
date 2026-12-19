// ---------------------------------------------------------------------------
// bash — the script a Bash command runs, read as the write guard reads it:
// its line continuations removed (continuations.mjs) and parsed by its
// tokenizer (tokenizer.mjs), never matched as text. command.mjs judges it.
//
// Bash runs a command one complete line at a time, so every whole line
// before one it cannot parse has run when it stops: `bash -c $'touch m\n
// echo "x'` creates `m`. When the tokenizer stops on an error bash raises
// on a lone line too (an unterminated quote or backtick, an unbalanced
// `)`: the tokenizer's `bashRefuses`), the command is read as the longest
// prefix of its whole lines that parses, and that one line on its own is no
// script at all, since bash refuses it whole. Every other reader error is
// one bash may not raise, as it runs a here-doc that never ends to the end
// of its input: the command is unreadable, which the hook refuses. So is
// nesting past the tokenizer's cap, and a command whose prefixes cost more
// than PARSE_BUDGET characters to try, since a hook that runs past its
// timeout lets the call through.
// ---------------------------------------------------------------------------

import { joinContinuations } from '../write-guard/continuations.mjs'
import { createParser } from '../write-guard/tokenizer.mjs'
import {
  NEWLINE,
  PARSE_BUDGET,
  SPLIT_OPENER,
  TOO_LONG
} from './bash.constant.mjs'
export { PARSE_BUDGET } from './bash.constant.mjs'

const parseText = ({ text }) => {
  const joined = joinContinuations({ source: text })
  if (joined.split) return { bashRefuses: false, problem: SPLIT_OPENER }
  try {
    return { script: createParser({ source: joined.text }).parseAll() }
  } catch (error) {
    if (!error?.unreadable) throw error
    return {
      bashRefuses: error.bashRefuses === true,
      deep: error.deep === true,
      problem: String(error.message)
    }
  }
}

/**
 * The script Bash runs for `command`: { script } for what it runs, or
 * { unreadable } when the tokenizer gives up on its nesting. `parse` reads
 * one text; a test passes its own to count the characters tried.
 */
export const bashScript = ({ command, parse = parseText }) => {
  const whole = parse({ text: command })
  if (whole.script !== undefined) return { script: whole.script }
  if (!whole.bashRefuses) return { unreadable: whole.problem }
  const lines = command.split(NEWLINE)
  // The prefixes of whole lines, longest first; the first that decides wins,
  // and none after it is parsed.
  const ends = Array.from(
    { length: Math.max(lines.length - 1, 0) },
    (_, index) => lines.length - 1 - index
  )
  const outcome = ends.reduce(
    (state, end) => {
      if (state.result !== null) return state
      const text = lines.slice(0, end).join(NEWLINE)
      const spent = state.spent + text.length
      if (spent > PARSE_BUDGET) return { result: { unreadable: TOO_LONG }, spent }
      const prefix = parse({ text })
      if (prefix.script !== undefined) {
        return { result: { script: prefix.script }, spent }
      }
      if (prefix.deep) return { result: { unreadable: prefix.problem }, spent }
      return { result: null, spent }
    },
    { result: null, spent: 0 }
  )
  return outcome.result ?? { script: [] }
}
