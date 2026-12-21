// ---------------------------------------------------------------------------
// continuations — removes every backslash-newline Bash removes before it
// reads a command: outside single quotes, `$'...'`, comments and quoted
// here-doc bodies. The tokenizer then reads `tou\<newline>ch` as touch and
// `$\<newline>(` as a substitution, as Bash runs them.
//
// A continuation that splits an opener (`$(`, `$'`, `$((` or `<<`) is not
// read: `split` records it, and the guard treats the command as one it
// cannot read.
//
// The reader holds its place in a `state` object and walks it with
// `repeat`, every step consuming at least one character.
//
// Ported from `joinContinuations` of Certifipago's
// .claude/scripts/enforce-agent-writes.mjs.
// ---------------------------------------------------------------------------

import { ANSI_BODY, repeat } from './scan.mjs'
import { CONTINUATION, OPENER_PREFIX_CHARS } from './continuations.constant.mjs'

// A here-doc opener: `<<` or `<<-`, never `<<<`, and the delimiter word.
const heredocOpen =
  /<<(-?)[ \t]*((?:[^\s;&|<>()'"\\]|\\.|'[^']*'|"(?:[^"\\]|\\.)*")+)/y

const endsContinued = ({ line }) => /(?:^|[^\\])(?:\\\\)*\\$/.test(line)

// The lines of one here-doc body, from `at` up to and including its
// delimiter line. An unquoted body drops its line continuations before the
// delimiter is compared, as Bash reads it; a quoted body is kept byte for
// byte.
const heredocBody = ({ at, doc, source }) => {
  const out = []
  const cursor = { at }
  repeat({
    bound: source.length,
    step: () => {
      if (cursor.at >= source.length) return false
      const newline = source.indexOf('\n', cursor.at)
      // The line being read, and the newline that ends it, which a
      // continuation moves on to the next one.
      const read = {
        line: source.slice(cursor.at, newline < 0 ? source.length : newline),
        newline
      }
      repeat({
        bound: source.length,
        step: () => {
          if (
            doc.quoted ||
            read.newline < 0 ||
            !endsContinued({ line: read.line.replace(/\r$/, '') })
          ) {
            return false
          }
          const next = source.indexOf('\n', read.newline + 1)
          read.line =
            read.line.replace(/\r?$/, '').slice(0, -1) +
            source.slice(read.newline + 1, next < 0 ? source.length : next)
          read.newline = next
          return true
        }
      })
      cursor.at = read.newline < 0 ? source.length : read.newline + 1
      out.push(read.line + (read.newline < 0 ? '' : '\n'))
      const bare = read.line.replace(/\r$/, '')
      return (
        (doc.strip ? bare.replace(/^\t+/, '') : bare) !== doc.delimiter
      )
    }
  })
  return { end: cursor.at, text: out.join('') }
}

/**
 * The command with its line continuations removed, `text`, and `split`,
 * true when a continuation splits an opener.
 */
export const joinContinuations = ({ source }) => {
  // The reader's place, the text joined so far, and whether a continuation
  // split an opener.
  const state = { at: 0, out: '', split: false }
  const pending = []
  // One frame per nesting level. `code` is a command context, where quotes
  // open and comments start; `"` is a double-quoted span, which a `$(` or a
  // backtick leaves for a new code frame, since quotes start over inside a
  // substitution. `closer` names what ends a code frame opened inside
  // another context, and `depth` counts its own parentheses.
  const frames = [{ closer: null, depth: 0, kind: 'code' }]
  const top = () => frames.at(-1)
  const copy = ({ stop }) => {
    state.out += source.slice(state.at, stop)
    state.at = stop
    return true
  }
  const openSubstitution = () => {
    const tick = source[state.at] === '`'
    frames.push({ closer: tick ? '`' : ')', depth: 0, kind: 'code' })
    return copy({ stop: state.at + (tick ? 1 : 2) })
  }
  const inDouble = () => {
    const c = source[state.at]
    if (c === '"') {
      frames.pop()
      return copy({ stop: state.at + 1 })
    }
    if ((c === '$' && source[state.at + 1] === '(') || c === '`') {
      return openSubstitution()
    }
    return copy({ stop: state.at + 1 })
  }
  const inCode = () => {
    const { at } = state
    const c = source[at]
    const frame = top()
    if (c === "'") {
      const end = source.indexOf("'", at + 1)
      return copy({ stop: end < 0 ? source.length : end + 1 })
    }
    if (c === '$' && source[at + 1] === "'") {
      ANSI_BODY.lastIndex = at + 2
      const match = ANSI_BODY.exec(source)
      return copy({ stop: match ? ANSI_BODY.lastIndex : source.length })
    }
    if (c === '"') {
      frames.push({ closer: null, depth: 0, kind: '"' })
      return copy({ stop: at + 1 })
    }
    if (c === '`' && frame.closer === '`') {
      frames.pop()
      return copy({ stop: at + 1 })
    }
    if ((c === '$' && source[at + 1] === '(') || c === '`') {
      return openSubstitution()
    }
    if (c === '(') frame.depth += 1
    if (c === ')') {
      if (frame.depth > 0) frame.depth -= 1
      else if (frame.closer === ')') frames.pop()
    }
    if (c === '#' && (at === 0 || /[\s;&|()]/.test(source[at - 1]))) {
      const newline = source.indexOf('\n', at)
      return copy({ stop: newline < 0 ? source.length : newline })
    }
    if (c === '<' && source[at + 1] === '<' && source[at + 2] !== '<') {
      heredocOpen.lastIndex = at
      const match = heredocOpen.exec(source)
      if (match) {
        pending.push({
          delimiter: match[2].replace(/\\(.)|['"]/g, '$1'),
          quoted: /['"\\]/.test(match[2]),
          strip: match[1] === '-'
        })
        return copy({ stop: heredocOpen.lastIndex })
      }
    }
    copy({ stop: at + 1 })
    if (c === '\n') {
      Array.from(pending.splice(0)).forEach((doc) => {
        const body = heredocBody({ at: state.at, doc, source })
        state.out += body.text
        state.at = body.end
      })
    }
    return true
  }
  // A continuation inside `$(`, `$'`, `$((` or `<<` is not read: `split`
  // records it, and the caller refuses the command.
  const nextAfterJoins = ({ at }) =>
    source.slice(at).replace(/^(?:\\\n)+/, '')[0] ?? ''
  const splitsOpener = () => {
    const next = nextAfterJoins({ at: state.at + CONTINUATION.length })
    const tail = state.out.slice(-OPENER_PREFIX_CHARS)
    const last = tail.at(-1)
    const before = tail.length === OPENER_PREFIX_CHARS ? tail[0] : ''
    return (
      (last === '$' && (next === '(' || next === "'")) ||
      (last === '<' && next === '<') ||
      (before === '$' && last === '(' && next === '(')
    )
  }
  repeat({
    bound: source.length,
    step: () => {
      if (state.at >= source.length) return false
      if (source[state.at] === '\\') {
        if (source[state.at + 1] === '\n') {
          state.split = state.split || splitsOpener()
        } else state.out += source.slice(state.at, state.at + 2)
        state.at += 2
        return true
      }
      return top().kind === '"' ? inDouble() : inCode()
    }
  })
  return { split: state.split, text: state.out }
}
