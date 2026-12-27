// @ts-check
// ---------------------------------------------------------------------------
// Rule: no-inline-directive (harness/lint-rules LINT-02, code-standards §20)
// Every comment that silences a check: an ESLint directive of any kind, a
// TypeScript directive, prettier-ignore, or a coverage ignore. The config
// also sets noInlineConfig, so no ESLint directive takes effect.
// ---------------------------------------------------------------------------

import { findInlineDirective } from './inline-directive.detect.mjs'

/** @type {import('eslint').Rule.RuleModule} */
export const noInlineDirective = {
  create(context) {
    return {
      Program() {
        context.sourceCode
          .getAllComments()
          .map((comment) => ({
            comment,
            found: findInlineDirective({
              text: comment.value,
              type: comment.type
            })
          }))
          .filter(({ found }) => found !== null)
          .forEach(({ comment, found }) =>
            context.report({
              data: { directive: found.directive, kind: found.kind },
              loc: comment.loc,
              messageId: 'inlineDirective'
            })
          )
      }
    }
  },
  meta: {
    docs: {
      description:
        'No comment silences a check: an ESLint, TypeScript, formatter or coverage directive (harness/lint-rules LINT-02).',
      url: 'docs/code-standards.md#20-lint-severity-ratchet'
    },
    messages: {
      inlineDirective:
        'Remove this {{kind}} directive (`{{directive}}`) and fix what it hides here: meet the shape the check asks for, or wrap a vendor signature in one adapter. A rule that is wrong is tuned in eslint.rules.mjs on the owner\'s word, never silenced inline (code-standards §20; the LAW "A check is never forced or skipped").'
    },
    schema: [],
    type: 'problem'
  }
}
