// @ts-check
// ---------------------------------------------------------------------------
// Rule: constant-placement (harness/lint-rules LINT-06, code-standards §3.1)
// A module-scope `const` the constant classifier calls a constant lives in a
// constant file: `*.constant.ts`, `*.constant.mjs` or `*.style.ts`. A test
// keeps its fixtures, and a framework constant stays in its route file.
// ---------------------------------------------------------------------------

import { classifyModule } from './constant-classifier.detect.mjs'
import { VERDICT } from './constant-classifier.constant.mjs'
import {
  constantFileFor,
  isConstantFile,
  isFrameworkName,
  isTestFile
} from './constant-rules.detect.mjs'

// The one detector of the rule (harness/literals LIT-29): every module-scope
// declarator of a constant the rule reports, so a hand-over entry gives the
// literal family exactly what this rule owns.
export const placedConstantsOf = ({ path, program }) =>
  isConstantFile({ path }) || isTestFile({ path })
    ? []
    : classifyModule({ program })
        .constants.filter(({ verdict }) => verdict === VERDICT.CONSTANT)
        .filter(
          ({ declarator }) =>
            !isFrameworkName({ name: declarator.id.name, path, program })
        )
        .map(({ declarator }) => declarator)

/** @type {import('eslint').Rule.RuleModule} */
export const constantPlacement = {
  create(context) {
    const path = context.filename
    return {
      Program: (program) =>
        placedConstantsOf({ path, program }).forEach((declarator) =>
            context.report({
              data: {
                name: declarator.id.name,
                target: constantFileFor({ path })
              },
              messageId: 'moveConstant',
              node: declarator.id
            })
          )
    }
  },
  meta: {
    docs: {
      description:
        'A module constant lives in a constant file (harness/lint-rules LINT-06).',
      url: 'docs/code-standards.md#31-type-placement'
    },
    messages: {
      moveConstant:
        'Move `{{name}}` to `{{target}}` beside this file (or the block\'s existing constant file), export it there and import it here: a fixed value lives in a constant file (code-standards §3.1).'
    },
    schema: [],
    type: 'suggestion'
  }
}
