// @ts-check
// ---------------------------------------------------------------------------
// Rule: no-let (harness/lint-rules LINT-04, code-standards §1.1)
// Every `let`, in production and test files alike. A `let` whose bindings all
// hold a value and are never written again is fixed to `const`; any other
// one is rewritten by hand, as the message says.
// ---------------------------------------------------------------------------

// Whether every binding of the declaration starts with a value and is never
// written after that: the one shape `const` replaces with no other change.
const isFixable = ({ declaration, sourceCode }) =>
  declaration.declarations.every(
    (declarator) =>
      declarator.init !== null ||
      declaration.parent.type === 'ForOfStatement' ||
      declaration.parent.type === 'ForInStatement'
  ) &&
  sourceCode
    .getDeclaredVariables(declaration)
    .every((variable) =>
      variable.references.every(
        (reference) => !reference.isWrite() || reference.init === true
      )
    )

/** @type {import('eslint').Rule.RuleModule} */
export const noLet = {
  create(context) {
    const { sourceCode } = context
    return {
      VariableDeclaration(declaration) {
        if (declaration.kind !== 'let') return
        const letToken = sourceCode.getFirstToken(declaration)
        /** @type {import('eslint').Rule.ReportFixer} */
        const fix = (fixer) => fixer.replaceText(letToken, 'const')
        context.report({
          fix: isFixable({ declaration, sourceCode }) ? fix : null,
          messageId: 'noLet',
          node: declaration
        })
      }
    }
  },
  meta: {
    docs: {
      description:
        'No `let`: a binding is a `const` (harness/lint-rules LINT-04).',
      url: 'docs/code-standards.md#11-es6-over-es5'
    },
    fixable: 'code',
    messages: {
      noLet:
        'Replace this `let` with a `const`: bind the value once with an expression (a ternary, a `reduce`, or a helper that returns it), and keep state that changes in a const holder (`const state = { current: 0 }`) or a closure (code-standards §1.1).'
    },
    schema: [],
    type: 'problem'
  }
}
