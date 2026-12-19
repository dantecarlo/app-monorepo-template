// ---------------------------------------------------------------------------
// braces — Bash's brace expansion, done before a command's words are
// judged, as Bash does it before any other expansion: `AGENTS.md{,.bak}` is
// two words, `AGENTS.md` and `AGENTS.md.bak`. A list (`{a,b}`), a sequence
// of numbers or letters (`{1..3}`, `{a..c}`, `{1..9..2}`, `{01..03}`) and
// nesting are read; a brace inside quotes is text, and so is one with no
// comma and no sequence (`{a}`, `{}`).
//
// Only braces inside one unquoted literal part are read. Past
// MAX_BRACE_WORDS words the word cannot be read, and the judge treats it as
// one built from what it cannot see.
// ---------------------------------------------------------------------------

import {
  BRACE_TOKEN,
  LETTERS,
  MAX_BRACE_WORDS,
  NUMBERS,
  OPEN_BRACE,
  ZERO_PADDED
} from './braces.constant.mjs'
import { repeat } from './scan.mjs'
export { MAX_BRACE_WORDS } from './braces.constant.mjs'

// The items of a sequence, or undefined when it holds more than the bound.
const sequenceOf = ({ body }) => {
  const numbers = NUMBERS.exec(body)
  const letters = numbers ? null : LETTERS.exec(body)
  const match = numbers ?? letters
  if (!match) return undefined
  const [from, to] = numbers
    ? [Number(match[1]), Number(match[2])]
    : [match[1].codePointAt(0), match[2].codePointAt(0)]
  const step = Math.abs(Number(match[3] ?? 1)) || 1
  const count = Math.floor(Math.abs(to - from) / step) + 1
  if (count > MAX_BRACE_WORDS) return { overflow: true }
  const width =
    numbers && (ZERO_PADDED.test(match[1]) || ZERO_PADDED.test(match[2]))
      ? Math.max(match[1].length, match[2].length)
      : 0
  const sign = to >= from ? 1 : -1
  return {
    items: Array.from({ length: count }, (_, n) => {
      const value = from + sign * n * step
      return numbers
        ? String(value).padStart(width, '0')
        : String.fromCodePoint(value)
    })
  }
}

// The `}` that closes the `{` at `open`, and the commas at its own depth;
// `end` is undefined when nothing closes it.
const closingOf = ({ open, text }) =>
  Array.from(text.slice(open).matchAll(BRACE_TOKEN)).reduce(
    (state, token) => {
      if (state.end !== undefined) return state
      const at = open + token.index
      if (token[0] === '{') return { ...state, depth: state.depth + 1 }
      if (token[0] === ',') {
        return state.depth === 1
          ? { ...state, commas: [...state.commas, at] }
          : state
      }
      const depth = state.depth - 1
      return depth > 0 ? { ...state, depth } : { ...state, depth, end: at }
    },
    { commas: [], depth: 0, end: undefined }
  )

// The group the `{` at `open` starts, when it expands: a list or a sequence.
const groupAt = ({ open, text }) => {
  const { commas, end } = closingOf({ open, text })
  if (end === undefined) return undefined
  if (commas.length > 0) {
    const cuts = [open, ...commas, end]
    const items = cuts
      .slice(0, -1)
      .map((cut, k) => text.slice(cut + 1, cuts[k + 1]))
    return { end, items, start: open }
  }
  const sequence = sequenceOf({ body: text.slice(open + 1, end) })
  return sequence === undefined ? undefined : { end, start: open, ...sequence }
}

// The first brace group of `text` that expands: where it starts and ends,
// and its items (or overflow).
const groupOf = ({ text }) =>
  Array.from(text.matchAll(OPEN_BRACE), ({ index }) => index).reduce(
    (found, open) => found ?? groupAt({ open, text }),
    undefined
  )

// How many braces the word's literal parts hold: each expansion removes two
// from the word it makes, so the walk below takes a bounded number of steps.
const bracesIn = ({ word }) =>
  word.parts.reduce(
    (sum, part) =>
      sum + ('lit' in part ? Array.from(part.lit.matchAll(OPEN_BRACE)).length : 0),
    0
  )

const expandable = ({ part }) =>
  'lit' in part && part.quoted !== true && part.lit.includes('{')

/**
 * The words `word` expands to, `{ words }`, or `{ overflow: true }` past
 * MAX_BRACE_WORDS. A word with nothing to expand is itself.
 */
export const braceExpand = ({ word }) => {
  const done = []
  const pending = [word]
  const walk = { overflow: false }
  // One word off the pending stack: done when nothing in it expands, else
  // its first group expanded back onto the stack.
  const step = () => {
    if (pending.length === 0) return false
    const next = pending.pop()
    const at = next.parts.findIndex(
      (part) =>
        expandable({ part }) && groupOf({ text: part.lit }) !== undefined
    )
    if (at < 0) {
      done.push(next)
      return true
    }
    const { lit } = next.parts[at]
    const group = groupOf({ text: lit })
    if (group.overflow) {
      walk.overflow = true
      return false
    }
    const head = lit.slice(0, group.start)
    const tail = lit.slice(group.end + 1)
    const expanded = group.items.map((item) => ({
      parts: next.parts.map((part, k) =>
        k === at ? { lit: `${head}${item}${tail}`, quoted: false } : part
      ),
      raw: next.raw
    }))
    if (done.length + pending.length + expanded.length > MAX_BRACE_WORDS) {
      walk.overflow = true
      return false
    }
    pending.push(...expanded.reverse())
    return true
  }
  repeat({
    bound: (MAX_BRACE_WORDS + 1) * (bracesIn({ word }) + 1),
    step
  })
  // A word the bound leaves unexpanded is read as one past the cap.
  if (walk.overflow || pending.length > 0) return { overflow: true }
  // `{AGENTS.md,}` leaves an empty word, which Bash drops: only an unquoted
  // part can be empty this way, so a word holding a quoted part stays.
  return {
    words: done.filter(
      (next) =>
        next === word ||
        !next.parts.every(
          (part) =>
            'lit' in part && part.quoted !== true && part.lit === ''
        )
    )
  }
}
