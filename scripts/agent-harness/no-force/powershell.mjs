// ---------------------------------------------------------------------------
// powershell — the statements a PowerShell command runs, for the LAW
// "A check is never forced or skipped" (AGENTS.md). The write guard does not
// parse PowerShell, so this is a small reader of its own: the statements of
// a command, each the texts of its words, and how deeply they nest, which
// command.mjs judges.
//
// A statement ends at `;`, `|`, `&` (and `&&`, `||`, the call operator) and
// a line end; a script block, a group or a subexpression (`{ }`, `( )`,
// `$( )`, `@( )`, `@{ }`) holds statements of its own, after which the
// outer statement goes on. A single-quoted string doubles its quote (`''`),
// a double-quoted one escapes with a backtick and doubles its quote too,
// and its `$( )` is read as statements. A backtick escapes outside quotes,
// and before a line end continues the line. `#` starts a comment at a
// word's start and `<# #>` is a block comment. A here-string's body
// (`@' '@`, `@" "@`) is text. A redirection's stream (`2>`, `*>&1`) is no
// word.
//
// The reader holds its place in a `{ at }` cursor and walks it with the
// write guard's `repeat`, every step consuming at least one character; a
// flat run (a single-quoted string, a parenthesis to match) is read by a
// regular expression, and only a `$( )` inside a double-quoted string
// recurses, as deep as it nests.
//
// A `$( )` in a string is matched to its `)` and then read again, so a
// command costs its length times that nesting. `work.read` counts the
// characters read, and past READ_BUDGET the reader stops and the command is
// `unreadable`, which the hook refuses: a hook that runs past its timeout
// lets the call through.
//
// Not read: a splatted hashtable (`@{ Force = $true }`) and a variable's
// value.
// ---------------------------------------------------------------------------

import { repeat } from '../write-guard/scan.mjs'
import {
  BLANKS,
  CLOSERS,
  DIGIT,
  DOUBLED_SINGLE,
  OPENERS,
  PAREN_TOKEN,
  PREFIXED_OPENERS,
  READ_BUDGET,
  SEPARATORS,
  STREAM,
  TOO_LONG,
  UNKNOWN_PART
} from './powershell.constant.mjs'
export { READ_BUDGET } from './powershell.constant.mjs'

// Sticky, so each read starts where its lastIndex is set.
const hereStringOpen = /@(['"])[ \t]*\r?\n/uy
const singleBody = /((?:[^']|'')*)('?)/uy

const lineEnd = ({ from, source }) => {
  const at = source.indexOf('\n', from)
  return at < 0 ? source.length : at
}

const blockCommentEnd = ({ from, source }) => {
  const at = source.indexOf('#>', from + 2)
  return at < 0 ? source.length : at + 2
}

// Where the here-string opened at `from` ends, or undefined when `from`
// opens none.
const hereStringEnd = ({ from, source }) => {
  hereStringOpen.lastIndex = from
  const open = hereStringOpen.exec(source)
  if (open === null) return undefined
  const closer = `\n${open[1]}@`
  const at = source.indexOf(closer, hereStringOpen.lastIndex - 1)
  return at < 0 ? source.length : at + closer.length
}

// The single-quoted string that opens at `from`: its text, each doubled
// quote one quote, and where it ends, past its closing quote when it has one.
const readSingle = ({ from, source }) => {
  singleBody.lastIndex = from + 1
  const [, body] = singleBody.exec(source)
  return {
    end: singleBody.lastIndex,
    text: body.replaceAll(DOUBLED_SINGLE, "'")
  }
}

// The `)` that closes the `(` at `from`, past the quotes inside: the first
// token that brings the depth back to zero, and none after it is read.
const matchingParen = ({ from, source, work }) => {
  const nesting = { depth: 0 }
  const close = source
    .slice(from)
    .matchAll(PAREN_TOKEN)
    .find(({ 0: token }) => {
      if (token === '(') nesting.depth += 1
      if (token === ')') nesting.depth -= 1
      return nesting.depth === 0
    })
  const at = close === undefined ? source.length : from + close.index
  work.read += at - from
  return at
}

const readDouble = ({ from, read, source, work }) => {
  const walk = { at: from + 1, depth: 0, nested: [], text: '' }
  repeat({
    bound: source.length,
    step: () => {
      if (walk.at >= source.length || work.read > READ_BUDGET) return false
      work.read += 1
      const c = source[walk.at]
      if (c === '`') {
        walk.text += source[walk.at + 1] ?? ''
        walk.at += 2
        return true
      }
      if (c === '"') {
        if (source[walk.at + 1] !== '"') {
          walk.at += 1
          return false
        }
        walk.text += '"'
        walk.at += 2
        return true
      }
      if (c === '$' && source[walk.at + 1] === '(') {
        const close = matchingParen({ from: walk.at + 1, source, work })
        const inner = read({
          command: source.slice(walk.at + 2, close),
          work
        })
        walk.nested.push(...inner.statements)
        walk.depth = Math.max(walk.depth, inner.depth + 1)
        walk.text += UNKNOWN_PART
        walk.at = close + 1
        return true
      }
      walk.text += c
      walk.at += 1
      return true
    }
  })
  return {
    depth: walk.depth,
    end: walk.at,
    nested: walk.nested,
    text: walk.text
  }
}

// The cursor past a redirection operator at `from`: `>`, `>>` and a merge
// into another stream, `>&1`.
const redirectEnd = ({ from, source }) => {
  const afterArrow = source[from + 1] === '>' ? from + 2 : from + 1
  return source[afterArrow] === '&' && DIGIT.test(source[afterArrow + 1] ?? '')
    ? afterArrow + 2
    : afterArrow
}

/**
 * The statements of the PowerShell `command`, each its words' texts, and
 * `depth`, how many blocks, groups and subexpressions the deepest one
 * sits in; `unreadable` says why when the command costs more than the
 * budget. `work` counts the characters read, those of an inner command read
 * again among them; a test passes its own to see the count.
 */
export const readStatements = ({ command, work = { read: 0 } }) => {
  const source = command
  const statements = []
  const outer = []
  // The reader's place: the character, the statement being read, the word
  // being built (null between words) and the deepest nesting seen.
  const state = { at: 0, current: [], depth: 0, word: null }
  const start = () => {
    state.current = []
    statements.push(state.current)
  }
  const endWord = () => {
    if (state.word !== null) state.current.push(state.word)
    state.word = null
  }
  const append = ({ text }) => {
    state.word = (state.word ?? '') + text
  }
  const open = () => {
    endWord()
    outer.push(state.current)
    state.depth = Math.max(state.depth, outer.length)
    start()
  }
  const close = () => {
    endWord()
    if (outer.length > 0) state.current = outer.pop()
    else start()
  }
  // One step from `state.at`: it reads what starts there and moves past it,
  // never by less than one character.
  const step = () => {
    const { at } = state
    const c = source[at]
    const next = source[at + 1]
    const hereEnd =
      c === '@' && state.word === null
        ? hereStringEnd({ from: at, source })
        : undefined
    if (BLANKS.has(c)) {
      endWord()
      state.at += 1
    } else if (c === '`') {
      if (next === '\r' && source[at + 2] === '\n') state.at += 3
      else {
        if (next !== '\n' && next !== undefined) append({ text: next })
        state.at += 2
      }
    } else if (c === '#' && state.word === null) {
      state.at = lineEnd({ from: at, source })
    } else if (c === '<' && next === '#') {
      endWord()
      state.at = blockCommentEnd({ from: at, source })
    } else if (hereEnd !== undefined) {
      append({ text: UNKNOWN_PART })
      state.at = hereEnd
    } else if (c === "'") {
      const read = readSingle({ from: at, source })
      append({ text: read.text })
      state.at = read.end
    } else if (c === '"') {
      const read = readDouble({
        from: at,
        read: readStatements,
        source,
        work
      })
      append({ text: read.text })
      statements.push(...read.nested)
      state.depth = Math.max(state.depth, outer.length + read.depth)
      state.at = read.end
    } else if (c === '$' && next === '{') {
      const brace = source.indexOf('}', at)
      const end = brace < 0 ? source.length : brace + 1
      append({ text: source.slice(at, end) })
      state.at = end
    } else if (PREFIXED_OPENERS.has(c) && OPENERS.has(next)) {
      open()
      state.at += 2
    } else if (OPENERS.has(c)) {
      open()
      state.at += 1
    } else if (CLOSERS.has(c)) {
      close()
      state.at += 1
    } else if (SEPARATORS.has(c)) {
      endWord()
      start()
      state.at += 1
    } else if (c === '>') {
      if (state.word !== null && STREAM.test(state.word)) state.word = null
      endWord()
      state.at = redirectEnd({ from: at, source })
    } else {
      append({ text: c })
      state.at += 1
    }
  }
  statements.push(state.current)
  repeat({
    bound: source.length,
    step: () => {
      if (state.at >= source.length || work.read > READ_BUDGET) return false
      const before = state.at
      step()
      // What a string cost was counted as it was read.
      if (source[before] !== '"') work.read += state.at - before
      return true
    }
  })
  endWord()
  return {
    depth: state.depth,
    statements: statements.filter((words) => words.length > 0),
    ...(work.read > READ_BUDGET ? { unreadable: TOO_LONG } : {})
  }
}

/** The statements of the PowerShell `command`, each its words' texts. */
export const statementsOf = ({ command }) =>
  readStatements({ command }).statements
