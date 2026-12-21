// @ts-check
// ---------------------------------------------------------------------------
// Rule: test-each-title (harness/lint-rules LINT-10, code-standards §9)
// The title of a table of tests names its row: `'%s'` with the row's name
// first, or a descriptive title with a printf placeholder or a `$name`. The
// table is the argument or the tagged template of `.each` or `.for`, at any
// depth of a chain (`test.concurrent.only.each`). The title is read through a
// template, a concatenation and a constant of the same file; one with a part
// whose text is elsewhere, a call or an import, is not judged.
// ---------------------------------------------------------------------------

import { variableNamed } from './single-object-params.detect.mjs'
import {
  ESCAPED_PERCENT,
  ROW_PLACEHOLDER,
  TABLE_FUNCTIONS,
  TABLE_METHODS
} from './test-each-title.constant.mjs'

const rootName = ({ node }) => {
  if (node.type === 'Identifier') return node.name
  if (node.type === 'MemberExpression') return rootName({ node: node.object })
  return node.type === 'CallExpression' ? rootName({ node: node.callee }) : null
}

// `test.each` of `test.each(rows)` or of a tagged table, however long the
// chain before the method; null when `node` hands no table to a test.
const tableName = ({ node }) => {
  const reader = { CallExpression: node.callee, TaggedTemplateExpression: node.tag }[
    node.type
  ]
  if (
    reader?.type !== 'MemberExpression' ||
    reader.computed ||
    !TABLE_METHODS.has(reader.property.name)
  ) {
    return null
  }
  const root = rootName({ node: reader.object })
  return TABLE_FUNCTIONS.has(root) ? `${root}.${reader.property.name}` : null
}

// The text each part gives, joined; null when one gives none.
const joinedText = ({ texts }) =>
  texts.includes(null) ? null : texts.join('')

/**
 * The text of a title, or null when a part of it is written elsewhere.
 * `seen` stops a constant defined through itself.
 */
const titleText = ({ node, scope, seen = [] }) => {
  const textOf = ({ part }) => titleText({ node: part, scope, seen })
  if (node === undefined) return null
  if (node.type === 'Literal') return String(node.value)
  if (node.type === 'TemplateLiteral') {
    return joinedText({
      texts: node.quasis.flatMap(({ value }, index) => [
        value.cooked,
        ...node.expressions
          .slice(index, index + 1)
          .map((part) => textOf({ part }))
      ])
    })
  }
  if (node.type === 'BinaryExpression' && node.operator === '+') {
    return joinedText({
      texts: [node.left, node.right].map((part) => textOf({ part }))
    })
  }
  if (node.type === 'TSAsExpression' || node.type === 'TSSatisfiesExpression') {
    return textOf({ part: node.expression })
  }
  if (node.type !== 'Identifier') return null
  const declarator = variableNamed({ name: node.name, scope })?.defs[0]?.node
  return declarator?.type === 'VariableDeclarator' &&
    declarator.parent.kind === 'const' &&
    declarator.id.type === 'Identifier' &&
    !seen.includes(declarator)
    ? titleText({
        node: declarator.init ?? undefined,
        scope,
        seen: [...seen, declarator]
      })
    : null
}

/** @type {import('eslint').Rule.RuleModule} */
export const testEachTitle = {
  create(context) {
    return {
      CallExpression: (node) => {
        const callee = tableName({ node: node.callee })
        if (callee === null) return
        const title = titleText({
          node: node.arguments[0],
          scope: context.sourceCode.getScope(node)
        })
        if (
          title === null ||
          ROW_PLACEHOLDER.test(title.replaceAll(ESCAPED_PERCENT, ''))
        ) {
          return
        }
        context.report({
          data: { callee },
          messageId: 'unnamedRow',
          node: node.arguments[0]
        })
      }
    }
  },
  meta: {
    docs: {
      description:
        'The title of a table of tests names its row (harness/lint-rules LINT-10).',
      url: 'docs/code-standards.md#9-tests--test--semantic-queries'
    },
    messages: {
      unnamedRow:
        "Name the row in this `{{callee}}` title: write `'%s'` with the row's name as its first element, or a descriptive title with a placeholder (`%s`, `%d`, `%i`, `%f`, `%j`, `%o`, `%#`, `%$`) or a `$name` (code-standards §9)."
    },
    schema: [],
    type: 'suggestion'
  }
}
