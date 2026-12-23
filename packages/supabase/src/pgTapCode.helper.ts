import { EMPTY_TEXT } from '@app/core'

import {
  BLOCK_COMMENT_CLOSE,
  BLOCK_COMMENT_OPEN,
  DOLLAR_QUOTE_TAG,
  DOLLAR_SIGN,
  ESCAPE_STRING_BODY,
  ESCAPE_STRING_PREFIX,
  IDENTIFIER_CHARACTER,
  IDENTIFIER_QUOTE,
  LINE_COMMENT,
  LINE_COMMENT_END,
  NOT_LINE_BREAK,
  PARAMETER_DIGIT,
  QUOTED_IDENTIFIER_BODY,
  STRING_BODY,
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

// The offset just past the quoted token `body` matches from `start`, its closing quote
// included, or UNCLOSED when no quote closes it.
const quotedEnd = ({
  body,
  sql,
  start
}: {
  body: RegExp
  sql: string
  start: number
}): number => {
  body.lastIndex = start
  const closing = start + (body.exec(sql)?.[0].length ?? 0)
  return sql[closing] === sql[start] ? closing + 1 : UNCLOSED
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
// when none starts there, and UNCLOSED when one starts and never ends. A block comment
// is not read here: it nests, so toPgTapCode counts it as it walks.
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
  if (character === SQL_QUOTE) {
    const prefix = sql[index - 1] ?? EMPTY_TEXT
    const isEscapeString =
      ESCAPE_STRING_PREFIX.test(prefix) &&
      !isIdentifierCharacter({ character: sql[index - 2] })
    return quotedEnd({
      body: isEscapeString ? ESCAPE_STRING_BODY : STRING_BODY,
      sql,
      start: index
    })
  }
  if (character === IDENTIFIER_QUOTE) {
    return quotedEnd({ body: QUOTED_IDENTIFIER_BODY, sql, start: index })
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
      !PARAMETER_DIGIT.test(sql[index + 1] ?? EMPTY_TEXT)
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
  // `commentDepth` counts the block comments open at `next`, which nest.
  const scan = {
    code: EMPTY_TEXT,
    commentDepth: 0,
    isUnclosed: false,
    next: 0,
    searchable: EMPTY_TEXT
  }
  const take = ({ end, isCode }: { end: number; isCode: boolean }) => {
    const token = sql.slice(scan.next, end)
    const blank = token.replace(NOT_LINE_BREAK, SQL_BLANK)
    scan.code += blank
    scan.searchable += isCode ? token : blank
    scan.next = end
  }
  const readAt = ({ index }: { index: number }) => {
    const pair = sql.slice(index, index + BLOCK_COMMENT_OPEN.length)
    if (pair === BLOCK_COMMENT_OPEN || scan.commentDepth > 0) {
      const isEdge =
        pair === BLOCK_COMMENT_OPEN || pair === BLOCK_COMMENT_CLOSE
      if (isEdge) scan.commentDepth += pair === BLOCK_COMMENT_OPEN ? 1 : -1
      take({ end: index + (isEdge ? pair.length : 1), isCode: false })
      return
    }
    const end = nonCodeEnd({ index, sql })
    if (end === index) {
      scan.code += sql[index]
      scan.searchable += sql[index]
      scan.next = index + 1
      return
    }
    if (end === UNCLOSED) scan.isUnclosed = true
    else {
      take({
        end,
        isCode:
          sql[index] === IDENTIFIER_QUOTE || sql[index] === SQL_DOLLAR
      })
    }
  }
  ;[...Array(sql.length).keys()].some((index) => {
    if (index >= scan.next) readAt({ index })
    return scan.isUnclosed
  })
  if (scan.isUnclosed || scan.commentDepth > 0) return null
  const { code, searchable } = scan
  return hasStrayDollar({ code, sql }) ? null : { code, searchable }
}
