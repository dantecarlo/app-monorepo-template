// @ts-check
// ---------------------------------------------------------------------------
// Rule: type-placement (harness/lint-rules LINT-08, code-standards §3.1)
// Every interface, type alias and enum lives in a `*.type.ts` or a declaration
// file, in every TypeScript file, tests included. A type derived from a
// constant or a schema moves too, reaching the value with `import type`.
// ---------------------------------------------------------------------------

import { KIND_BY_TYPE } from './type-placement.constant.mjs'
import { isTypeFile, typeFileFor } from './type-placement.detect.mjs'

// Every node below `node`, `node` included.
const nodesBelow = ({ node }) => [
  node,
  ...Object.entries(node)
    .filter(([key]) => key !== 'parent')
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((value) => typeof value?.type === 'string')
    .flatMap((child) => nodesBelow({ node: child }))
]

// The one detector of the rule (harness/literals LIT-29): every interface,
// type alias and enum of a file that is no type file, so a hand-over entry
// gives the literal family exactly what this rule owns.
export const placedTypesOf = ({ path, program }) =>
  isTypeFile({ path })
    ? []
    : nodesBelow({ node: program }).filter((node) => Object.hasOwn(KIND_BY_TYPE, node.type))

/** @type {import('eslint').Rule.RuleModule} */
export const typePlacement = {
  create(context) {
    const path = context.filename
    const report = ({ node }) =>
      context.report({
        data: {
          kind: KIND_BY_TYPE[node.type],
          name: node.id.name,
          target: typeFileFor({ path })
        },
        messageId: 'moveType',
        node: node.id
      })
    return {
      Program: (program) =>
        placedTypesOf({ path, program }).forEach((node) => report({ node }))
    }
  },
  meta: {
    docs: {
      description:
        'Every type lives in a type file (harness/lint-rules LINT-08).',
      url: 'docs/code-standards.md#31-type-placement'
    },
    messages: {
      moveType:
        'Move the {{kind}} `{{name}}` to `{{target}}` (the block\'s type file), export it there and import it here with `import type` (`import` for an enum); a type derived from a constant or a schema reaches it with `import type` too (code-standards §3.1).'
    },
    schema: [],
    type: 'suggestion'
  }
}
