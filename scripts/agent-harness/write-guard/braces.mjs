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
  RANGE,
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

// Every `{` of `text`, in order: where it starts, the commas at its own
// depth, and the `}` that closes it, `end`, undefined when nothing does. The
// text is read once, whatever its nesting.
const bracesOf = ({ text }) => {
  const braces = []
  const open = []
  Array.from(text.matchAll(BRACE_TOKEN)).forEach(({ 0: token, index }) => {
    if (token === '{') {
      const brace = { commas: [], end: undefined, start: index }
      braces.push(brace)
      open.push(brace)
    } else if (token === ',') open.at(-1)?.commas.push(index)
    else if (open.length > 0) open.pop().end = index
  })
  return braces
}

// The group one closed brace makes, when it expands: a list or a sequence.
const groupFrom = ({ commas, end, start, text }) => {
  if (commas.length > 0) {
    const cuts = [start, ...commas, end]
    const items = cuts
      .slice(0, -1)
      .map((cut, k) => text.slice(cut + 1, cuts[k + 1]))
    return { end, items, start }
  }
  const sequence = sequenceOf({ body: text.slice(start + 1, end) })
  return sequence === undefined ? undefined : { end, start, ...sequence }
}

// The first brace group of `text` that expands: where it starts and ends,
// and its items (or overflow). Text with no comma and no `..` holds none.
const groupOf = ({ text }) => {
  if (!text.includes(',') && !text.includes(RANGE)) return undefined
  const found = { group: undefined }
  bracesOf({ text }).some(({ commas, end, start }) => {
    if (end === undefined) return false
    found.group = groupFrom({ commas, end, start, text })
    return found.group !== undefined
  })
  return found.group
}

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

// The first part of `word` that expands, as its index and its first group.
const expansionOf = ({ word }) => {
  const found = { at: -1, group: undefined }
  word.parts.some((part, at) => {
    if (!expandable({ part })) return false
    found.group = groupOf({ text: part.lit })
    if (found.group === undefined) return false
    found.at = at
    return true
  })
  return found
}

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
    const { at, group } = expansionOf({ word: next })
    if (at < 0) {
      done.push(next)
      return true
    }
    const { lit } = next.parts[at]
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
