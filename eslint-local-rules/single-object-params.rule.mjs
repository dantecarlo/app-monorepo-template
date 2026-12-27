// @ts-check
// ---------------------------------------------------------------------------
// Rule: single-object-params (harness/lint-rules LINT-09, code-standards §5)
// Every function of ours takes one destructured object, even with one
// parameter, in every file, tests and scripts included. A positional
// parameter stays only where the caller dictates the signature, decided by
// callee, by JSX attribute, or by a package's type or call
// (./single-object-params.detect.mjs); no list of names exempts anything.
// ---------------------------------------------------------------------------

import {
  isDictatedFunction,
  isVendorStandIn,
  packageImportsOf,
  parameterNames,
  takesOneObject
} from './single-object-params.detect.mjs'

/** @type {import('eslint').Rule.RuleModule} */
export const singleObjectParams = {
  create(context) {
    if (isVendorStandIn({ path: context.filename })) return {}
    const imports = { current: new Set() }
    const check = ({ node }) => {
      if (takesOneObject({ params: node.params })) return
      if (isDictatedFunction({ context, imports: imports.current, node })) return
      const names = parameterNames({ params: node.params }).join(', ')
      context.report({ data: { names }, messageId: 'positional', node })
    }
    return {
      ArrowFunctionExpression: (node) => check({ node }),
      FunctionDeclaration: (node) => check({ node }),
      FunctionExpression: (node) => check({ node }),
      Program: (program) => {
        imports.current = packageImportsOf({ program })
      }
    }
  },
  meta: {
    docs: {
      description:
        'A function of ours takes one destructured object; a positional parameter stays only where its caller dictates it (harness/lint-rules LINT-09).',
      url: 'docs/code-standards.md#5-single-object-parameters'
    },
    messages: {
      positional:
        'Take one object and destructure it: `({ {{names}} }) =>` here, and pass `{ {{names}} }` at each call (code-standards §5). A positional parameter stays only where the caller dictates it: the callback of an array, promise, string or event method, a JSX attribute, or a function handed to, typed by or returned to a package\'s export.'
    },
    schema: [],
    type: 'suggestion'
  }
}
