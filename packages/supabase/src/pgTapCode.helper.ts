import {
  BACKSLASH,
  BLOCK_COMMENT_CLOSE,
  BLOCK_COMMENT_OPEN,
  DOLLAR_QUOTE_TAG,
  DOLLAR_SIGN,
  ESCAPE_STRING_PREFIX,
  HORIZONTAL_SPACE,
  IDENTIFIER_CHARACTER,
  IDENTIFIER_QUOTE,
  LINE_COMMENT,
  LINE_COMMENT_END,
  NEWLINE,
  NOT_LINE_BREAK,
  PARAMETER_DIGIT,
  UNCLOSED
} from '#src/pgTapCode.constant'
import type { IPgTapCode } from '#src/pgTapCode.type'
import { SQL_BLANK, SQL_DOLLAR, SQL_QUOTE } from '#src/sqlCode.constant'

const isIdentifierCharacter = ({
  character
}: {
  character: string | undefined
}): boolean =>
  character !== undefined && IDENTIFIER_CHARACTER.test(character)

const lineCommentEnd = ({
  sql,
  start
}: {
  sql: string
  start: number
}): number => {
  const length = sql.slice(start).search(LINE_COMMENT_END)
  return length === -1 ? sql.length : start + length
}

const blockCommentEnd = ({
  sql,
  start
}: {
  sql: string
  start: number
}): number => {
  const walk = ({
    depth,
    index
  }: {
    depth: number
    index: number
  }): number => {
    const close = sql.indexOf(BLOCK_COMMENT_CLOSE, index)
    if (close === -1) return UNCLOSED
    const open = sql
      .slice(index, close + BLOCK_COMMENT_OPEN.length - 1)
      .indexOf(BLOCK_COMMENT_OPEN)
    if (open !== -1) {
      return walk({
        depth: depth + 1,
        index: index + open + BLOCK_COMMENT_OPEN.length
      })
    }
    const next = close + BLOCK_COMMENT_CLOSE.length
    return depth === 1 ? next : walk({ depth: depth - 1, index: next })
  }
  return walk({ depth: 0, index: start })
}

// The offset of the `'` that continues a string closed just before `start`: past spaces,
// tabs, form feeds, vertical tabs, newlines and `--` comments, with at least one newline,
// as scan.l's `quotecontinue` reads it; -1 when the string ends there.
const continuationQuote = ({
  sql,
  start
}: {
  sql: string
  start: number
}): number => {
  const walk = ({
    crossedNewline,
    index
  }: {
    crossedNewline: boolean
    index: number
  }): number => {
    if (index >= sql.length) return -1
    const character = sql[index]
    if (character === SQL_QUOTE) return crossedNewline ? index : -1
    if (NEWLINE.test(character)) {
      return walk({ crossedNewline: true, index: index + 1 })
    }
    if (HORIZONTAL_SPACE.test(character)) {
      return walk({ crossedNewline, index: index + 1 })
    }
    if (sql.startsWith(LINE_COMMENT, index)) {
      return walk({
        crossedNewline,
        index: lineCommentEnd({ sql, start: index })
      })
    }
    return -1
  }
  return walk({ crossedNewline: false, index: start })
}

const quotedEnd = ({
  backslashEscapes,
  quote,
  sql,
  start
}: {
  backslashEscapes: boolean
  quote: string
  sql: string
  start: number
}): number => {
  const walk = ({ index }: { index: number }): number => {
    const closing = sql.indexOf(quote, index)
    const escape = backslashEscapes
      ? sql
          .slice(index, closing === -1 ? undefined : closing)
          .indexOf(BACKSLASH)
      : -1
    if (escape !== -1) return walk({ index: index + escape + 2 })
    if (closing === -1) return UNCLOSED
    if (sql[closing + 1] === quote) return walk({ index: closing + 2 })
    const continued =
      quote === SQL_QUOTE
        ? continuationQuote({ sql, start: closing + quote.length })
        : -1
    if (continued === -1) return closing + quote.length
    return walk({ index: continued + quote.length })
  }
  return walk({ index: start + quote.length })
}

const dollarQuoteEnd = ({
  sql,
  start
}: {
  sql: string
  start: number
}): number => {
  const tag = DOLLAR_QUOTE_TAG.exec(sql.slice(start))?.[0]
  if (tag === undefined) return start
  const close = sql.indexOf(tag, start + tag.length)
  return close === -1 ? UNCLOSED : close + tag.length
}

// The offset just past the token that is not code starting at `index`: `index` itself
// when none starts there, and UNCLOSED when one starts and never ends.
const nonCodeEnd = ({
  index,
  sql
}: {
  index: number
  sql: string
}): number => {
  const character = sql[index]
  const pair = sql.slice(index, index + LINE_COMMENT.length)
  if (pair === LINE_COMMENT) return lineCommentEnd({ sql, start: index })
  if (pair === BLOCK_COMMENT_OPEN)
    return blockCommentEnd({ sql, start: index })
  if (character === SQL_QUOTE) {
    const prefix = sql[index - 1] ?? ''
    return quotedEnd({
      backslashEscapes:
        ESCAPE_STRING_PREFIX.test(prefix) &&
        !isIdentifierCharacter({ character: sql[index - 2] }),
      quote: SQL_QUOTE,
      sql,
      start: index
    })
  }
  if (character === IDENTIFIER_QUOTE) {
    return quotedEnd({
      backslashEscapes: false,
      quote: IDENTIFIER_QUOTE,
      sql,
      start: index
    })
  }
  if (
    character === SQL_DOLLAR &&
    !isIdentifierCharacter({ character: sql[index - 1] })
  ) {
    return dollarQuoteEnd({ sql, start: index })
  }
  return index
}

// A `$` left in the code that is neither inside an identifier nor a positional parameter.
const hasStrayDollar = ({
  code,
  sql
}: {
  code: string
  sql: string
}): boolean =>
  [...code.matchAll(DOLLAR_SIGN)].some(
    ({ index = 0 }) =>
      !isIdentifierCharacter({ character: sql[index - 1] }) &&
      !PARAMETER_DIGIT.test(sql[index + 1] ?? '')
  )

/**
 * A pgTAP file split as the Postgres lexer splits it, in two views as long as the file,
 * line breaks kept, so each offset still points at the same character: `code` with every
 * comment, string, quoted identifier and dollar-quoted body blanked to spaces, and
 * `searchable` with only the comments and strings blanked. Null when a token never closes
 * or a `$` pairs with nothing, since then the statements cannot be told apart.
 */
export const toPgTapCode = ({
  sql
}: {
  sql: string
}): IPgTapCode | null => {
  const scan = [...Array(sql.length).keys()].reduce(
    (state, index) => {
      if (state.isUnclosed || index < state.next) return state
      const end = nonCodeEnd({ index, sql })
      if (end === UNCLOSED) return { ...state, isUnclosed: true }
      if (end === index) {
        return {
          code: state.code + sql[index],
          isUnclosed: false,
          next: index + 1,
          searchable: state.searchable + sql[index]
        }
      }
      const token = sql.slice(index, end)
      const blank = token.replace(NOT_LINE_BREAK, SQL_BLANK)
      const isCode =
        token.startsWith(IDENTIFIER_QUOTE) || token.startsWith(SQL_DOLLAR)
      return {
        code: state.code + blank,
        isUnclosed: false,
        next: end,
        searchable: state.searchable + (isCode ? token : blank)
      }
    },
    { code: '', isUnclosed: false, next: 0, searchable: '' }
  )
  if (scan.isUnclosed) return null
  const { code, searchable } = scan
  return hasStrayDollar({ code, sql }) ? null : { code, searchable }
}
