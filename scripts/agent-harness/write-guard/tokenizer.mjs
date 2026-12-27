// ---------------------------------------------------------------------------
// tokenizer — the write guard's reader of a Bash command: a shell parser,
// not a pattern, so a redirect, a quote or a substitution is read as Bash
// reads it.
//
//   script  = [{ type: 'cmd', words, redirects, op } | { type: 'group', ... }]
//   word    = { parts, raw }   part = { lit, quoted } | { param, op, alt }
//                                   | { sub } | { safe, subs } | { process, sub }
//                                   | { array, subs }
//
// `op` is the operator FOLLOWING the item: `|` means it feeds the next one.
// A here-doc's body lands on its redirect once the line that opens it ends.
// What it cannot read throws scan.mjs's `unreadable` error; `deep` marks
// one past the nesting cap, which would cost more than the hook's timeout.
// `case` is read by tokenizer.case.mjs. Backslash-newlines are removed first,
// by continuations.mjs.
//
// Ported from the tokenizer of Certifipago's
// .claude/scripts/enforce-agent-writes.mjs.
// ---------------------------------------------------------------------------

import {
  ANSI_BODY,
  decodeAnsi,
  repeat,
  UNKNOWN,
  unreadable
} from './scan.mjs'
import { CASE_START, createCaseReader } from './tokenizer.case.mjs'
import {
  ARITHMETIC_COMMAND,
  ARITHMETIC_OPEN,
  ARRAY_ASSIGNMENT,
  ARRAY_BLANKS,
  BLANKS,
  BRACED,
  CONDITION_CLOSE,
  CONDITION_OPEN,
  CONDITION_OPERATORS,
  CONDITION_SINGLES,
  COPROC,
  DUP_TARGET,
  EXTGLOB_OPENER,
  FOR,
  FUNCTION,
  GROUP_OPEN,
  KEYWORD_REACH,
  KEYWORDS,
  MAX_NESTING,
  PLAIN_DOUBLE,
  PLAIN_WORD,
  QUOTED_TOKEN,
  REDIRECT,
  REGEX_MATCH,
  SUBSTITUTION_OPEN,
  TIME,
  TIME_POSIX,
  WORD_END
} from './tokenizer.constant.mjs'
export { KEYWORDS } from './tokenizer.constant.mjs'

/**
 * Where a simple command's own words start: past the keywords before it,
 * the `-p` of `time -p`, the name `coproc NAME { … }` gives its group, and
 * the `function NAME` that opens a function body, so the body's first
 * command is read as the command.
 */
export const commandStart = ({ words }) => {
  const { at, found } = keywordWalk({ from: 0, words })
  return found ? at : words.length
}

// The walk over the keywords of `words` from `from`: `at`, the first word
// past them, `found`, whether there is one yet, and `settled`, the furthest
// place a word still to come cannot change, where a later walk goes on.
const keywordWalk = ({ from, words }) => {
  // Each step moves past one word or two.
  const walk = { at: from, found: false, settled: from }
  repeat({
    bound: words.length,
    step: () => {
      if (walk.at >= words.length) return false
      // A keyword looks two words ahead at most (`coproc NAME {`).
      if (walk.at + KEYWORD_REACH < words.length) walk.settled = walk.at
      const raw = words[walk.at].raw
      if (raw === FUNCTION) {
        walk.at += 2
      } else if (raw === COPROC && words[walk.at + 2]?.raw === GROUP_OPEN) {
        walk.at += 2
      } else if (KEYWORDS.has(raw)) {
        walk.at += raw === TIME && words[walk.at + 1]?.raw === TIME_POSIX ? 2 : 1
      } else {
        walk.found = true
        return false
      }
      return true
    }
  })
  return walk
}

// The words before `(` that make it a function's `name()`: one name, or
// `function` and a name.
const isFunctionName = ({ words }) =>
  words.length === 1 ||
  (words.length === 2 && words[0].raw === FUNCTION)

// Whether `((` after `words` starts an arithmetic command: where a command
// starts (past its keywords), or after `for`.
const startsArithmetic = ({ words }) => {
  const at = commandStart({ words })
  return (
    at === words.length || (at === words.length - 1 && words[at].raw === FOR)
  )
}

// Reads, before each word a command takes, whether its `words` so far are
// inside a `[[ … ]]` not yet closed. It is asked after every word, and reads
// only the newest one and the keywords a word could still change, so a long
// condition is not read again at each of its words.
const conditionReader = ({ words }) => {
  const seen = { closed: false, from: 0 }
  return () => {
    seen.closed = seen.closed || words.at(-1)?.raw === CONDITION_CLOSE
    if (seen.closed) return false
    const { at, found, settled } = keywordWalk({ from: seen.from, words })
    seen.from = settled
    return found && words[at].raw === CONDITION_OPEN
  }
}

// An operator of a condition, kept as a word of its own.
const operatorWord = ({ text }) => ({
  parts: [{ lit: text, quoted: true }],
  raw: text
})

const backtickBody = /((?:[^`\\]|\\[\s\S])*)`/y
// A double-quoted body up to its closing quote, a backslash escaping one.
const doubleBody = /(?:\\[\s\S]|[^"\\])*/y

export const createParser = ({ depth = 0, source }) => {
  const s = source
  const pending = []
  // The parser's place in `s`, and how deep it is nested.
  const cursor = { at: 0, level: depth }

  const sticky = ({ pattern }) => {
    pattern.lastIndex = cursor.at
    const match = pattern.exec(s)
    if (match) cursor.at = pattern.lastIndex
    return match
  }

  const skipBlanks = () => {
    sticky({ pattern: BLANKS })
  }

  const skipComment = () => {
    const newline = s.indexOf('\n', cursor.at)
    cursor.at = newline < 0 ? s.length : newline
  }

  const atComment = () =>
    s[cursor.at] === '#' && (cursor.at === 0 || /[\s;&|()]/.test(s[cursor.at - 1]))

  const readHeredocs = () => {
    Array.from(pending.splice(0)).forEach((doc) => {
      const lines = []
      const body = { closed: false }
      repeat({
        bound: s.length,
        step: () => {
          if (cursor.at >= s.length) return false
          const newline = s.indexOf('\n', cursor.at)
          const end = newline < 0 ? s.length : newline
          const line = s.slice(cursor.at, end).replace(/\r$/, '')
          cursor.at = end + 1
          body.closed =
            (doc.strip ? line.replace(/^\t+/, '') : line) === doc.delimiter
          if (!body.closed) lines.push(line)
          return !body.closed
        }
      })
      if (!body.closed) unreadable({ problem: 'an unterminated here-doc' })
      doc.heredoc.body = lines.join('\n')
    })
  }

  const parseBacktick = () => {
    backtickBody.lastIndex = cursor.at + 1
    const match = backtickBody.exec(s)
    if (!match) {
      return unreadable({
        bashRefuses: true,
        problem: 'an unterminated backtick'
      })
    }
    cursor.at = backtickBody.lastIndex
    const inner = match[1].replace(/\\([`\\$])/g, '$1')
    return {
      sub: createParser({ depth: cursor.level, source: inner }).parseAll()
    }
  }

  // An arithmetic expression from `from` to the `))` that closes it, at
  // depth 0 of its own parentheses: a `$(...)`, a backtick or a nested
  // `$((` inside it still runs, and `subs` keeps those for the judge. On
  // `closed`, the cursor is past the `))`.
  const scanArithmetic = ({ from }) => {
    const subs = []
    const walk = { at: from, closed: false, nested: 0 }


    repeat({
      bound: s.length,
      step: () => {
        if (walk.at >= s.length) return false
        if (s[walk.at] === '$' && s[walk.at + 1] === '(') {
          cursor.at = walk.at
          if (s.startsWith(ARITHMETIC_OPEN, walk.at)) {
            subs.push(...parseArithmetic().subs)
          } else {
            cursor.at += 2
            subs.push(parseList({ closer: ')' }))
          }
          walk.at = cursor.at
          return true
        }
        if (s[walk.at] === '`') {
          cursor.at = walk.at
          subs.push(parseBacktick().sub)
          walk.at = cursor.at
          return true
        }
        if (s[walk.at] === ')' && walk.nested === 0) {
          walk.closed = s[walk.at + 1] === ')'
          return false
        }
        if (s[walk.at] === '(') walk.nested += 1
        if (s[walk.at] === ')') walk.nested -= 1
        walk.at += 1
        return true
      }
    })
    if (walk.closed) cursor.at = walk.at + 2
    return { closed: walk.closed, subs }
  }

  // `$(( ... ))` evaluates to a number; its substitutions still run.
  const parseArithmetic = () => {
    const { closed, subs } = scanArithmetic({
      from: cursor.at + ARITHMETIC_OPEN.length
    })
    if (!closed) unreadable({ problem: 'an unterminated $((' })
    return { safe: true, subs }
  }

  // `((…))` where a command starts, `for ((…;…;…))` among them: arithmetic,
  // read as a group of the substitutions it runs. A `((` that closes no
  // `))` is two subshells, as bash reads `((cd a); ls)`, and undefined.
  const parseArithmeticCommand = ({ redirects }) => {
    const start = cursor.at
    const scanned = () => {
      try {
        return scanArithmetic({ from: cursor.at + ARITHMETIC_COMMAND.length })
      } catch (error) {
        if (!error?.unreadable) throw error
        return { closed: false }
      }
    }
    const found = scanned()
    if (!found.closed) {
      cursor.at = start
      return undefined
    }
    return { op: '', redirects, script: found.subs.flat(), type: 'group' }
  }

  const parseBraced = () => {
    const end = s.indexOf('}', cursor.at + 2)
    if (end < 0) unreadable({ problem: 'an unterminated ${' })
    const inner = s.slice(cursor.at + 2, end)
    cursor.at = end + 1
    const match = BRACED.exec(inner)
    return match
      ? { alt: match[3] ?? '', op: match[2] ?? '', param: match[1] }
      : { alt: '', op: '?', param: UNKNOWN }
  }

  const parseDollar = ({ parts, quoted }) => {
    const next = s[cursor.at + 1]
    if (s.startsWith(ARITHMETIC_OPEN, cursor.at)) {
      parts.push(parseArithmetic())
    } else if (next === '(') {
      cursor.at += 2
      parts.push({ sub: parseList({ closer: ')' }) })
    } else if (next === '{') {
      parts.push(parseBraced())
    } else if (next === "'" && !quoted) {
      ANSI_BODY.lastIndex = cursor.at + 2
      const match = ANSI_BODY.exec(s)
      if (!match) {
        unreadable({ bashRefuses: true, problem: 'an unterminated quote' })
      }
      parts.push({
        lit: decodeAnsi({ text: match?.[1] ?? '' }),
        quoted: true
      })
      cursor.at = ANSI_BODY.lastIndex
    } else {
      const name = /^(?:[A-Za-z_]\w*|[\d@*#?$!-])/.exec(s.slice(cursor.at + 1))
      if (name) {
        parts.push({ alt: '', op: '', param: name[0] })
        cursor.at += 1 + name[0].length
      } else {
        parts.push({ lit: '$', quoted })
        cursor.at += 1
      }
    }
  }

  // Inside double quotes, or a whole here-doc body when `toEnd` is set.
  const parseDouble = ({ parts, toEnd }) => {
    const span = { closed: toEnd, text: '' }

    const flush = () => {
      parts.push({ lit: span.text, quoted: true })
      span.text = ''
    }
    repeat({
      bound: s.length,
      step: () => {
        if (cursor.at >= s.length) return false
        const c = s[cursor.at]
        if (c === '"' && !toEnd) {
          cursor.at += 1
          span.closed = true
          return false
        }
        if (c === '\\') {
          const next = s[cursor.at + 1] ?? ''
          span.text += '$`"\\\n'.includes(next)
            ? next.replace('\n', '')
            : c + next
          cursor.at += 2
        } else if (c === '$') {
          flush()
          parseDollar({ parts, quoted: true })
        } else if (c === '`') {
          flush()
          parts.push(parseBacktick())
        } else {
          span.text += sticky({ pattern: PLAIN_DOUBLE })?.[0] ?? ''
        }
        return true
      }
    })
    if (!span.closed) {
      unreadable({ bashRefuses: true, problem: 'an unterminated quote' })
    }
    flush()
  }

  // Where the `quote` opened before `from` closes, past escaped ones inside
  // double quotes; -1 when it never does.
  const closingQuote = ({ from, quote }) => {
    if (quote === "'") return s.indexOf("'", from)
    doubleBody.lastIndex = from
    doubleBody.exec(s)
    const at = doubleBody.lastIndex
    return s[at] === '"' ? at : -1
  }

  // Whether the double-quoted text from `from` to `to` holds a command
  // substitution, `$(` or a backtick, that bash would run. Only that text is
  // read: a token of what follows could be as long as the command.
  const substitutes = ({ from, to }) =>
    s
      .slice(from, to)
      .matchAll(QUOTED_TOKEN)
      .some(({ 0: token }) => token === '`' || token === SUBSTITUTION_OPEN)

  // The `(…)` of an extended glob at the cursor, nested ones included.
  const extglobGroup = () => {
    const start = cursor.at
    const glob = { depth: 0 }
    repeat({
      bound: s.length,
      step: () => {
        if (cursor.at >= s.length) return false
        const c = s[cursor.at]
        if (c === '`' || (c === '$' && s[cursor.at + 1] === '(')) {
          unreadable({ problem: 'a substitution inside an extended glob' })
        }
        if (c === '\\') {
          cursor.at += 2
          return true
        }
        if (c === "'" || c === '"') {
          // A quoted `)` or `|` is text of the pattern, not its syntax.
          const end = closingQuote({ from: cursor.at + 1, quote: c })
          if (end < 0) {
            unreadable({ problem: 'an unterminated quote in an extended glob' })
          }
          if (c === '"' && substitutes({ from: cursor.at + 1, to: end })) {
            unreadable({ problem: 'a substitution inside an extended glob' })
          }
          cursor.at = end + 1
          return true
        }
        if (c === '(') glob.depth += 1
        if (c === ')') glob.depth -= 1
        cursor.at += 1
        return glob.depth > 0
      }
    })
    if (glob.depth > 0) unreadable({ problem: 'an unterminated extended glob' })
    return s.slice(start, cursor.at)
  }

  // The elements of an array assignment, from past its `(` to past the `)`
  // that closes it, each read as a word: a quote or a substitution in one
  // counts, and a comment or a newline between them is skipped. A variable
  // that holds an array names no path, so the part carries only the
  // scripts its elements run. What a list would hold there, an operator or
  // a redirect, is unreadable.
  const arrayElements = () => {
    const subs = []
    repeat({
      bound: s.length,
      step: () => {
        sticky({ pattern: ARRAY_BLANKS })
        if (cursor.at >= s.length) unreadable({ problem: 'an unterminated array' })
        if (s[cursor.at] === ')') {
          cursor.at += 1
          return false
        }
        if (atComment()) {
          skipComment()
          return true
        }
        const before = cursor.at
        const word = parseWord()
        if (cursor.at === before) {
          unreadable({ problem: `an unexpected ${s[cursor.at]} in an array` })
        }
        subs.push(
          ...word.parts.flatMap((part) =>
            'sub' in part ? [part.sub] : (part.subs ?? [])
          )
        )
        return true
      }
    })
    return { array: true, subs }
  }

  const parseWord = () => {
    const start = cursor.at
    const parts = []
    const span = { text: '' }
    const flush = () => {
      if (span.text !== '') parts.push({ lit: span.text, quoted: false })
      span.text = ''
    }
    repeat({
      bound: s.length,
      step: () => {
        if (cursor.at >= s.length) return false
        const c = s[cursor.at]
        if (c === '(' && EXTGLOB_OPENER.test(span.text)) {
          // An extended glob, `!(a|b)`: kept in its word as a literal.
          span.text += extglobGroup()
        } else if (c === '(' && ARRAY_ASSIGNMENT.test(span.text)) {
          // An array assignment, `a=(1 "$(x)")`: its elements are words.
          flush()
          cursor.at += 1
          parts.push(arrayElements())
        } else if (WORD_END.test(c)) {
          return false
        } else if (c === '\\') {
          // An escaped character is quoted: `\*` is no glob, `\~` no home.
          if (s[cursor.at + 1] !== '\n' && s[cursor.at + 1] !== undefined) {
            flush()
            parts.push({ lit: s[cursor.at + 1], quoted: true })
          }
          cursor.at += 2
        } else if (c === "'") {
          const end = s.indexOf("'", cursor.at + 1)
          if (end < 0) {
            unreadable({ bashRefuses: true, problem: 'an unterminated quote' })
          }
          flush()
          parts.push({ lit: s.slice(cursor.at + 1, end), quoted: true })
          cursor.at = end + 1
        } else if (c === '"') {
          flush()
          cursor.at += 1
          parseDouble({ parts, toEnd: false })
        } else if (c === '$') {
          flush()
          parseDollar({ parts, quoted: false })
        } else if (c === '`') {
          flush()
          parts.push(parseBacktick())
        } else {
          span.text += sticky({ pattern: PLAIN_WORD })?.[0] ?? ''
        }
        return true
      }
    })
    flush()
    return { parts, raw: s.slice(start, cursor.at) }
  }

  const processSubstitution = () => {
    if (!((s[cursor.at] === '<' || s[cursor.at] === '>') && s[cursor.at + 1] === '(')) {
      return undefined
    }
    const start = cursor.at
    cursor.at += 2
    const sub = parseList({ closer: ')' })
    return { parts: [{ process: true, sub }], raw: s.slice(start, cursor.at) }
  }

  const parseRedirect = () => {
    if ((s[cursor.at] === '<' || s[cursor.at] === '>') && s[cursor.at + 1] === '(')
      return undefined
    const match = sticky({ pattern: REDIRECT })
    if (!match) return undefined
    const [, fd, op] = match
    skipBlanks()
    if (op === '<<' || op === '<<-') {
      const delimiter = parseWord()
      const heredoc = { body: '', expand: !/["'\\]/.test(delimiter.raw) }
      pending.push({
        delimiter: delimiter.parts.map((part) => part.lit ?? '').join(''),
        heredoc,
        strip: op === '<<-'
      })
      return { fd, heredoc, op }
    }
    if ((op === '>&' || op === '<&') && sticky({ pattern: DUP_TARGET })) {
      return op === '<&'
        ? { fd, op: 'dup', reads: true }
        : { fd, op: 'dup' }
    }
    const target = processSubstitution() ?? parseWord()
    if (target.parts.length === 0) {
      unreadable({ problem: `a ${op} with no target` })
    }
    return { fd, op: op === '>&' ? '&>' : op, target }
  }

  // The regex after `=~` in `[[ … ]]`: its parentheses and `|` are its
  // own, and so is a blank inside its parentheses. Quotes are read as in a
  // word; a substitution inside it is not, and is unreadable.
  const parseRegex = () => {
    const start = cursor.at
    const nesting = { depth: 0 }
    repeat({
      bound: s.length,
      step: () => {
        if (cursor.at >= s.length) return false
        const c = s[cursor.at]
        if (nesting.depth === 0 && (/\s/u.test(c) || c === ')' || c === ';')) {
          return false
        }
        if (c === '`' || (c === '$' && s[cursor.at + 1] === '(')) {
          unreadable({ problem: 'a substitution inside a regex' })
        }
        if (c === '\\') {
          cursor.at += 2
        } else if (c === "'" || c === '"') {
          const end = closingQuote({ from: cursor.at + 1, quote: c })
          if (end < 0) {
            unreadable({ bashRefuses: true, problem: 'an unterminated quote' })
          }
          if (c === '"' && substitutes({ from: cursor.at + 1, to: end })) {
            unreadable({ problem: 'a substitution inside a regex' })
          }
          cursor.at = end + 1
        } else {
          if (c === '(') nesting.depth += 1
          if (c === ')') nesting.depth -= 1
          cursor.at += 1
        }
        return true
      }
    })
    if (nesting.depth > 0) unreadable({ problem: 'an unterminated regex' })
    const raw = s.slice(start, cursor.at)
    return { parts: [{ lit: raw, quoted: true }], raw }
  }

  const parseParenthesis = ({ redirects, words }) => {
    if (isFunctionName({ words }) && s[cursor.at + 1] === ')') {
      // `name()` or `function name()`: a function definition; its body
      // follows as commands.
      cursor.at += 2
      return { op: '', redirects, type: 'cmd', words: [] }
    }
    // A subshell may follow `do`, `then` or `!`; anything else is not shell
    // syntax (bash refuses an unquoted `app/(group)/x.tsx` too).
    if (
      words.some((word) => !KEYWORDS.has(word.raw)) ||
      redirects.length > 0
    ) {
      unreadable({ problem: 'an unexpected parenthesis' })
    }
    cursor.at += 1
    return {
      op: '',
      redirects,
      script: parseList({ closer: ')' }),
      type: 'group'
    }
  }

  const parseCommand = () => {
    const words = []
    const redirects = []
    const command = { group: undefined }
    const inCondition = conditionReader({ words })
    repeat({
      bound: s.length,
      step: () => {
        skipBlanks()
        if (cursor.at >= s.length) return false
        const c = s[cursor.at]
        const before = cursor.at
        const condition = inCondition()
        if (atComment()) skipComment()
        else if (condition && CONDITION_OPERATORS.has(s.slice(cursor.at, cursor.at + 2))) {
          words.push(operatorWord({ text: s.slice(cursor.at, cursor.at + 2) }))
          cursor.at += 2
        } else if (condition && words.at(-1)?.raw === REGEX_MATCH) {
          words.push(parseRegex())
        } else if (condition && CONDITION_SINGLES.has(c)) {
          words.push(operatorWord({ text: c }))
          cursor.at += 1
        } else if ('\n;|)'.includes(c) || (c === '&' && s[cursor.at + 1] !== '>')) {
          return false
        } else if (
          c === '(' &&
          s[cursor.at + 1] === '(' &&
          redirects.length === 0 &&
          startsArithmetic({ words })
        ) {
          command.group = parseArithmeticCommand({ redirects })
          if (command.group === undefined) {
            command.group = parseParenthesis({ redirects, words })
          }
          return false
        } else if (c === '(') {
          command.group = parseParenthesis({ redirects, words })
          return false
        } else {
          const redirect = parseRedirect()
          if (redirect) redirects.push(redirect)
          else words.push(processSubstitution() ?? parseWord())
        }
        if (cursor.at === before) unreadable({ problem: `an unexpected ${c}` })
        return true
      }
    })
    return command.group ?? { op: '', redirects, type: 'cmd', words }
  }

  // `closer` is '' at the top, ')' inside `$(` or `(`, and 'case' inside an
  // arm, which ends at `;;` (consumed) or at `esac` (left for the case
  // reader).
  const parseList = ({ closer }) => {
    const items = []
    const list = { closed: false }
    cursor.level += 1
    if (cursor.level > MAX_NESTING) {
      unreadable({
        deep: true,
        problem: `substitutions or groups nested deeper than ${MAX_NESTING}`
      })
    }
    const follow = ({ op }) => {
      const last = items.at(-1)
      if (last) last.op = op
    }
    repeat({
      bound: s.length,
      step: () => {
        skipBlanks()
        if (cursor.at >= s.length) return false
        const c = s[cursor.at]
        const two = s.slice(cursor.at, cursor.at + 2)
        if (c === ')') {
          if (closer !== ')') {
            unreadable({ bashRefuses: true, problem: 'an unbalanced )' })
          }
          cursor.at += 1
          list.closed = true
          return false
        }
        if (closer === 'case' && cases.atArmEnd()) {
          list.closed = true
          return false
        }
        if (c === '\n') {
          cursor.at += 1
          follow({ op: ';' })
          readHeredocs()
        } else if (atComment()) skipComment()
        else if (c === ';') {
          cursor.at += two === ';;' ? 2 : 1
          follow({ op: ';' })
        } else if (two === '&&' || two === '||' || two === '|&') {
          cursor.at += 2
          follow({ op: two })
        } else if (c === '|' || (c === '&' && s[cursor.at + 1] !== '>')) {
          cursor.at += 1
          follow({ op: c })
        } else if (sticky({ pattern: CASE_START })) {
          items.push(cases.parseCase())
        } else {
          const before = cursor.at
          items.push(parseCommand())
          if (cursor.at === before) unreadable({ problem: `an unexpected ${c}` })
        }
        return true
      }
    })
    if (closer && !list.closed) {
      unreadable({
        problem:
          closer === 'case'
            ? 'an unterminated case'
            : 'an unterminated $( or ('
      })
    }
    cursor.level -= 1
    return items
  }

  // What the case reader sees of this parser: the cursor itself, so a move
  // of either is the other's, with the readers it shares set on it.
  const cases = createCaseReader({
    cursor: Object.assign(cursor, {
      atComment,
      parseList,
      parseWord,
      readHeredocs,
      skipBlanks,
      skipComment,
      source: s,
      sticky
    })
  })

  const parseAll = () => {
    const script = parseList({ closer: '' })
    if (pending.length > 0)
      unreadable({ problem: 'an unterminated here-doc' })
    return script
  }

  const parseExpanding = () => {
    const parts = []
    parseDouble({ parts, toEnd: true })
    return parts
  }

  return { parseAll, parseExpanding }
}
