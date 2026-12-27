// @ts-check
// ---------------------------------------------------------------------------
// Rule: no-jsx-spread (harness/lint-rules LINT-03, code-standards §11)
// react/jsx-props-no-spreading under a message that names the fix (LINT-12).
// The detection, its options included, is the plugin's own `create`, which
// reports by message id; only the text of that message is this module's.
// ---------------------------------------------------------------------------

import react from 'eslint-plugin-react'

const spreading = react.rules['jsx-props-no-spreading']

/** @type {import('eslint').Rule.RuleModule} */
export const noJsxSpread = {
  create(context) {
    return spreading.create(context)
  },
  meta: {
    ...spreading.meta,
    docs: {
      description:
        'A JSX element names every prop it takes (harness/lint-rules LINT-03).',
      url: 'docs/code-standards.md#11-no-jsx-prop-spreading'
    },
    messages: {
      noSpreading:
        "Name each prop this element takes, such as `disabled={disabled}`, instead of spreading an object into it: read it from the component's parameters, and declare in its props type only the props it hands on (code-standards §11)."
    }
  }
}
