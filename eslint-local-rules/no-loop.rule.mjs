// @ts-check
// ---------------------------------------------------------------------------
// Rule: no-loop (harness/lint-rules LINT-05, code-standards §1.1)
// Every loop statement, in production and test files alike: `for`,
// `for...in`, `for...of`, `for await...of`, `while` and `do...while`. The
// message names the expression that replaces the loop's shape; a loop whose
// own body awaits names the tooling package's sequential runner.
// ---------------------------------------------------------------------------

import {
  FUNCTION_TYPES,
  LOOP_FIXES,
  SEQUENTIAL_FIX,
  SEQUENTIAL_SHAPE
} from './no-loop.constant.mjs'

const isLoop = ({ node }) => Object.hasOwn(LOOP_FIXES, node.type)

// The loop an `await` belongs to: its nearest loop ancestor with no function
// between them, or none.
const loopOfAwait = ({ context, node }) => {
  const owner = context.sourceCode
    .getAncestors(node)
    .toReversed()
    .find(
      (ancestor) =>
        FUNCTION_TYPES.has(ancestor.type) || isLoop({ node: ancestor })
    )
  return owner !== undefined && isLoop({ node: owner }) ? owner : null
}

/** @type {import('eslint').Rule.RuleModule} */
export const noLoop = {
  create(context) {
    const awaiting = new WeakSet()
    const report = ({ loop }) => {
      const { fix, shape } =
        loop.await === true || awaiting.has(loop)
          ? { fix: SEQUENTIAL_FIX, shape: SEQUENTIAL_SHAPE }
          : LOOP_FIXES[loop.type]
      context.report({ data: { fix, shape }, messageId: 'noLoop', node: loop })
    }
    return {
      AwaitExpression: (node) => {
        const loop = loopOfAwait({ context, node })
        if (loop !== null) awaiting.add(loop)
      },
      'DoWhileStatement:exit': (loop) => report({ loop }),
      'ForInStatement:exit': (loop) => report({ loop }),
      'ForOfStatement:exit': (loop) => report({ loop }),
      'ForStatement:exit': (loop) => report({ loop }),
      'WhileStatement:exit': (loop) => report({ loop })
    }
  },
  meta: {
    docs: {
      description:
        'No loop statement: an array method or the sequential runner states the intent (harness/lint-rules LINT-05).',
      url: 'docs/code-standards.md#11-es6-over-es5'
    },
    messages: {
      noLoop: 'Replace this {{shape}}: {{fix}} (code-standards §1.1).'
    },
    schema: [],
    type: 'problem'
  }
}
