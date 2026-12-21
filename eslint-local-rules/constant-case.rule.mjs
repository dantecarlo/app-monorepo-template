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
import { isVendorStandIn } from './single-object-params.detect.mjs'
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

// The scopes from `scope` up to, and with, `until`.
const scopesUpTo = ({ scope, until }) =>
  scope === null || scope === until
    ? [until]
    : [scope, ...scopesUpTo({ scope: scope.upper, until })]

// Whether the new name is already bound where the binding or one of its
// references would see it: in its own scope, or any scope a reference passes
// through on its way there. Renaming then would capture or clash.
const isNameTaken = ({ expected, variable }) =>
  variable.scope.set.has(expected) ||
  variable.references.some(({ from }) =>
    scopesUpTo({ scope: from, until: variable.scope }).some((scope) =>
      scope.set.has(expected)
    )
  ) ||
  variable.scope.through.some(({ identifier }) => identifier.name === expected)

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
              !isFrameworkName({ name: declarator.id.name, path, program })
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
            const exported = isExported({ declaration, variable })
            // A vendor stand-in exports the vendor's own names.
            if (exported && isVendorStandIn({ path })) return
            const taken = isNameTaken({ expected, variable })
            /** @type {import('eslint').Rule.ReportFixer} */
            const fix = (fixer) =>
              renameEdits({ expected, fixer, name, variable })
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
        'Rename `{{name}}` to `{{expected}}`: it is pure data, a fixed value, which is an ALL_CAPS constant kept in a `*.constant.*` file; a value that holds a function would be camelCase behaviour (code-standards §4).',
      rename: 'Rename it to `{{expected}}` here; update its importers too.',
      runtimeValue:
        'Rename `{{name}}` to `{{expected}}`: it holds a function or is made at run time (a call, a holder the module writes into), which is camelCase behaviour, or PascalCase for a component; pure data would be an ALL_CAPS constant in a `*.constant.*` file (code-standards §4).'
    },
    schema: [],
    type: 'suggestion'
  }
}
