// ---------------------------------------------------------------------------
// The inline directives local/no-inline-directive and the no-force sweep
// refuse (harness/lint-rules LINT-02), each read the way its own tool reads
// it, from the comment's text:
// - ESLint reads a block comment for any directive and a line comment for the
//   line forms only, from the first character, so a JSDoc never is one;
// - TypeScript, Prettier and the coverage tools also read a JSDoc line;
// - TypeScript obeys `@ts-ignore` and `@ts-expect-error` on the last line of
//   a block comment, whatever the lines above it say, and with any text
//   joined to them. `onLastLine` marks the pattern read there.
// ---------------------------------------------------------------------------

export const COMMENT_TYPE = Object.freeze({ BLOCK: 'Block', LINE: 'Line' })

// What ends a line for TypeScript.
export const LINE_BREAK = /[\n\r\u2028\u2029]/u

export const INLINE_DIRECTIVES = Object.freeze([
  {
    kind: 'ESLint',
    pattern:
      /^\s*(?<directive>eslint(?:-env|-enable|-disable(?:-next-line|-line)?)?|exported|globals?)(?:\s|$)/u,
    types: [COMMENT_TYPE.BLOCK]
  },
  {
    kind: 'ESLint',
    pattern: /^\s*(?<directive>eslint-disable(?:-next-line|-line))(?:\s|$)/u,
    types: [COMMENT_TYPE.LINE]
  },
  {
    kind: 'TypeScript',
    pattern: /^[\s*/]*(?<directive>@ts-(?:expect-error|ignore|nocheck\b))/u,
    types: [COMMENT_TYPE.BLOCK, COMMENT_TYPE.LINE]
  },
  {
    kind: 'TypeScript',
    onLastLine: true,
    pattern: /^\s*[*/]*\s*(?<directive>@ts-(?:expect-error|ignore))/u,
    types: [COMMENT_TYPE.BLOCK]
  },
  {
    kind: 'formatter',
    pattern: /^[\s*]*(?<directive>prettier-ignore)\b/u,
    types: [COMMENT_TYPE.BLOCK, COMMENT_TYPE.LINE]
  },
  {
    kind: 'coverage',
    pattern:
      /^[\s*]*(?<directive>(?:c8|istanbul|v8)\s+ignore|node:coverage\s+(?:disable|enable|ignore))\b/u,
    types: [COMMENT_TYPE.BLOCK, COMMENT_TYPE.LINE]
  }
])
