// ---------------------------------------------------------------------------
// inline-directive.detect — decides whether a comment is an inline directive
// that silences a check, shared by local/no-inline-directive and the no-force
// sweep (scripts/verify-no-force.mjs), so the two read one definition.
// ---------------------------------------------------------------------------

import { INLINE_DIRECTIVES } from './inline-directive.constant.mjs'

// `{ directive, kind }` of the directive a comment holds, or null. `type` is
// the comment's kind, Block or Line, and `text` its value without the
// delimiters.
export const findInlineDirective = ({ text, type }) =>
  INLINE_DIRECTIVES.filter(({ types }) => types.includes(type))
    .map(({ kind, pattern }) => ({
      kind,
      match: text.match(pattern)
    }))
    .filter(({ match }) => match !== null)
    .map(({ kind, match }) => ({ directive: match.groups.directive, kind }))
    .at(0) ?? null
