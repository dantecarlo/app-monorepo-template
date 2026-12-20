// ---------------------------------------------------------------------------
// inline-directive.detect — decides whether a comment is an inline directive
// that silences a check, shared by local/no-inline-directive and the no-force
// sweep (scripts/verify-no-force.mjs), so the two read one definition.
// ---------------------------------------------------------------------------

import { INLINE_DIRECTIVES, LINE_BREAK } from './inline-directive.constant.mjs'

// `{ directive, index, kind }` of the directive a comment holds, or null.
// `type` is the comment's kind, Block or Line, `text` its value without the
// delimiters, and `index` where the directive starts in `text`.
export const findInlineDirective = ({ text, type }) => {
  const lastLine = text.split(LINE_BREAK).at(-1)
  return (
    INLINE_DIRECTIVES.filter(({ types }) => types.includes(type))
      .map(({ kind, onLastLine = false, pattern }) => {
        const start = onLastLine ? text.length - lastLine.length : 0
        return { kind, match: text.slice(start).match(pattern), start }
      })
      .filter(({ match }) => match !== null)
      .map(({ kind, match, start }) => {
        const { directive } = match.groups
        return {
          directive,
          index: start + match[0].length - directive.length,
          kind
        }
      })
      .at(0) ?? null
  )
}
