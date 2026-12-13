// @ts-check
// ---------------------------------------------------------------------------
// Rule: constant-case (harness/lint-rules LINT-07, code-standards §4)
// A module-scope `const` the constant classifier calls a constant is named in
// ALL_CAPS; any other one is not. A binding no other module can import is
// renamed with its references; an exported one gets a suggestion, since its
// importers change with it.
// ---------------------------------------------------------------------------

import { classifyModule } from './constant-classifier.detect.mjs'
import { ALL_CAPS, VERDICT } from './constant-classifier.constant.mjs'
import {
  isFrameworkName,
  toAllCaps,
  toCamelCase
} from './constant-rules.detect.mjs'

const isExported = ({ declaration, variable }) =>
  declaration.parent.type === 'ExportNamedDeclaration' ||
  variable.references.some(
    ({ identifier }) =>
      identifier.parent.type === 'ExportSpecifier' ||
      identifier.parent.type === 'ExportDefaultDeclaration'
  )

// Every edit that renames the binding: its declaration and each reference, a
// shorthand property keeping its key.
const renameEdits = ({ expected, fixer, name, variable }) =>
  [...variable.identifiers, ...variable.references.map(({ identifier }) => identifier)]
    .filter(
      (identifier, index, all) =>
        all.findIndex((other) => other.range[0] === identifier.range[0]) ===
        index
    )
    .map((identifier) =>
      identifier.parent.type === 'Property' &&
      identifier.parent.shorthand &&
      identifier.parent.value === identifier
        ? fixer.replaceText(identifier.parent, `${name}: ${expected}`)
        : fixer.replaceText(identifier, expected)
    )

/** @type {import('eslint').Rule.RuleModule} */
export const constantCase = {
  create(context) {
    const path = context.filename
    const { sourceCode } = context
    return {
      Program: (program) =>
        classifyModule({ program })
          .constants.filter(
            ({ declarator }) =>
              !isFrameworkName({ name: declarator.id.name, path })
          )
          .map(({ declaration, declarator, verdict }) => {
            const { name } = declarator.id
            const isConstant = verdict === VERDICT.CONSTANT
            return {
              declaration,
              declarator,
              expected: isConstant
                ? toAllCaps({ name })
                : toCamelCase({ name }),
              isConstant,
              name,
              wrong: isConstant !== ALL_CAPS.test(name)
            }
          })
          .filter(({ wrong }) => wrong)
          .forEach(({ declaration, declarator, expected, isConstant, name }) => {
            const [variable] = sourceCode.getDeclaredVariables(declarator)
            const taken = sourceCode
              .getScope(declarator)
              .set.has(expected)
            const fix = (fixer) =>
              renameEdits({ expected, fixer, name, variable })
            const exported = isExported({ declaration, variable })
            context.report({
              data: { expected, name },
              fix: taken || exported ? null : fix,
              messageId: isConstant ? 'fixedValue' : 'runtimeValue',
              node: declarator.id,
              suggest:
                taken || !exported
                  ? []
                  : [{ data: { expected }, fix, messageId: 'rename' }]
            })
          })
    }
  },
  meta: {
    docs: {
      description:
        'A fixed value is named in ALL_CAPS, a value made at run time is not (harness/lint-rules LINT-07).',
      url: 'docs/code-standards.md#4-typescript-naming-conventions'
    },
    fixable: 'code',
    hasSuggestions: true,
    messages: {
      fixedValue:
        'Rename `{{name}}` to `{{expected}}`: it holds a fixed value, which is named in ALL_CAPS (code-standards §4).',
      rename: 'Rename it to `{{expected}}` here; update its importers too.',
      runtimeValue:
        'Rename `{{name}}` to `{{expected}}`: it is made at run time (a call, a function, or an object that holds one), which is named in camelCase, or PascalCase for a component (code-standards §4).'
    },
    schema: [],
    type: 'suggestion'
  }
}
