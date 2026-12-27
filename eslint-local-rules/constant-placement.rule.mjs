// @ts-check
// ---------------------------------------------------------------------------
// Rule: constant-placement (harness/lint-rules LINT-06, code-standards §3.1)
// A module-scope `const` the constant classifier calls a constant lives in a
// constant file: `*.constant.ts`, `*.constant.mjs` or `*.style.ts`. A test
// keeps its fixtures, and a framework constant stays in its route file.
// ---------------------------------------------------------------------------

import { classifyModule, heldValueOf } from './constant-classifier.detect.mjs'
import { VERDICT } from './constant-classifier.constant.mjs'
import {
  constantFileFor,
  isConstantFile,
  isFrameworkName,
  isTestFile
} from './constant-rules.detect.mjs'
import { copyScope, isCopy } from './literal.detect.mjs'
import { literalsContextFor } from './literals-root.detect.mjs'
import { isRawColor } from './style-positioning.detect.mjs'

const textOfValue = ({ value }) => {
  if (value?.type === 'Literal') return typeof value.value === 'string' ? value.value : null
  return value?.type === 'TemplateLiteral' && value.expressions.length === 0
    ? value.quasis.map(({ value: quasi }) => quasi.cooked ?? '').join('')
    : null
}

// harness/literals LIT-20 rows 1 and 2: a constant whose value the literal
// family gives to a raw colour or to copy is its content rule's, since the fix
// is a token or a catalog key, never a constant file.
const isContentConstant = ({ declarator, path, settings }) => {
  const value = heldValueOf({ node: declarator.init })
  const text = textOfValue({ value })
  if (text === null) return false
  if (isRawColor({ value: text })) return true
  const { contract, layout } = literalsContextFor({ filename: path, settings })
  if (contract === null) return false
  const copy = copyScope({ copyFolder: layout.folderOf({ id: contract.copyLayer }), path })
  return copy.judged && isCopy({ inCopyLayer: copy.inCopyLayer, node: value })
}

// The one detector of the rule (harness/literals LIT-29): every module-scope
// declarator of a constant the rule reports, so a hand-over entry gives the
// literal family exactly what this rule owns.
export const placedConstantsOf = ({ path, program, settings }) =>
  isConstantFile({ path }) || isTestFile({ path })
    ? []
    : classifyModule({ program })
        .constants.filter(({ verdict }) => verdict === VERDICT.CONSTANT)
        .filter(
          ({ declarator }) =>
            !isFrameworkName({ name: declarator.id.name, path, program })
        )
        .filter(({ declarator }) => !isContentConstant({ declarator, path, settings }))
        .map(({ declarator }) => declarator)

/** @type {import('eslint').Rule.RuleModule} */
export const constantPlacement = {
  create(context) {
    const path = context.filename
    return {
      Program: (program) =>
        placedConstantsOf({ path, program, settings: context.settings }).forEach((declarator) =>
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
