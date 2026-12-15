// @ts-check
// ---------------------------------------------------------------------------
// Rule: test-each-title (harness/lint-rules LINT-10, code-standards §9)
// The title of a `test.each`, `it.each` or `describe.each` table names its
// row: `'%s'` with the row's name first, or a descriptive title with a printf
// placeholder or a `$name`. A title that is not a literal is not judged.
// ---------------------------------------------------------------------------

import {
  EACH_CALLEES,
  ROW_PLACEHOLDER
} from './test-each-title.constant.mjs'

// The base name of `test.each`, `test.concurrent.each` and the like, or null.
const eachBase = ({ callee }) => {
  if (
    callee.type !== 'MemberExpression' ||
    callee.computed ||
    callee.property.name !== 'each'
  ) {
    return null
  }
  const root =
    callee.object.type === 'MemberExpression' ? callee.object.object : callee.object
  return root.type === 'Identifier' && EACH_CALLEES.has(root.name)
    ? root.name
    : null
}

// The text of a literal title, or null for any other shape.
const literalTitle = ({ node }) => {
  if (node?.type === 'Literal' && typeof node.value === 'string') {
    return node.value
  }
  return node?.type === 'TemplateLiteral' && node.expressions.length === 0
    ? node.quasis[0].value.cooked
    : null
}

/** @type {import('eslint').Rule.RuleModule} */
export const testEachTitle = {
  create(context) {
    return {
      CallExpression: (node) => {
        if (node.callee.type !== 'CallExpression') return
        const base = eachBase({ callee: node.callee.callee })
        const title = literalTitle({ node: node.arguments[0] })
        if (base === null || title === null || ROW_PLACEHOLDER.test(title)) {
          return
        }
        context.report({
          data: { callee: base },
          messageId: 'unnamedRow',
          node: node.arguments[0]
        })
      }
    }
  },
  meta: {
    docs: {
      description:
        'A `.each` title names its row (harness/lint-rules LINT-10).',
      url: 'docs/code-standards.md#9-tests--test--semantic-queries'
    },
    messages: {
      unnamedRow:
        "Name the row in this `{{callee}}.each` title: write `'%s'` with the row's name as its first element, or a descriptive title with a placeholder (`%s`, `%d`, `%i`, `%f`, `%j`, `%o`, `%#`) or a `$name` (code-standards §9)."
    },
    schema: [],
    type: 'suggestion'
  }
}
