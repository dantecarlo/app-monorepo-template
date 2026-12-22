// @ts-check
// ---------------------------------------------------------------------------
// Rule: no-magic-value (harness/literals LIT-01 to LIT-12, LIT-18, LIT-27,
// LIT-29; code-standards §7)
// A string or a number outside the contexts that pass it is refused under the
// message of its kind, which names where it goes. The classifier is
// ./literal.detect.mjs; the repository's paths come from its literals
// contract (./literals-contract.detect.mjs), read once per root. A contract
// that fails is reported once, and nothing else is judged.
// ---------------------------------------------------------------------------

import { constantFileFor } from './constant-rules.detect.mjs'
import {
  classifyLiteral,
  copyScope,
  literalFileScope,
  textOf
} from './literal.detect.mjs'
import { LITERAL_KIND } from './literal.constant.mjs'
import { literalsContextFor } from './literals-root.detect.mjs'
import {
  CONTRACT_MESSAGE_ID,
  KIND_FIXES,
  NO_HAND_OVER
} from './no-magic-value.constant.mjs'
import { typeFileFor } from './type-placement.detect.mjs'

// The nodes the hand-over entries of the file's config give their rules
// (LIT-29), as source ranges.
const handedRanges = ({ entries, path, program }) =>
  entries
    .flatMap(({ detector }) => detector({ path, program }))
    .map(({ range }) => range)

const insideAny = ({ node, ranges }) =>
  ranges.some(([start, end]) => node.range[0] >= start && node.range[1] <= end)

const destinationOf = ({ kind, path }) =>
  kind === LITERAL_KIND.TYPE_LITERAL_OUTSIDE_TYPE_FILE ||
  kind === LITERAL_KIND.RUNTIME_VALUE_IN_TYPE_FILE
    ? typeFileFor({ path })
    : constantFileFor({ path })

/** @type {import('eslint').Rule.RuleModule} */
export const noMagicValue = {
  create(context) {
    const path = context.filename
    const settings = context.settings.literals ?? {}
    const { contract, findings, layout } = literalsContextFor({
      filename: path,
      settings: context.settings
    })
    if (contract === null) {
      return {
        Program: (program) =>
          context.report({
            data: { findings: findings.join('; ') },
            messageId: CONTRACT_MESSAGE_ID,
            node: program
          })
      }
    }
    if (!literalFileScope({ contract, path })) return {}
    const copy = copyScope({
      copyFolder: layout.folderOf({ id: contract.copyLayer }),
      path
    })
    const program = context.sourceCode.ast
    const ranges = handedRanges({
      entries: settings.handOver ?? NO_HAND_OVER,
      path,
      program
    })
    const judge = ({ node }) => {
      const verdict = classifyLiteral({
        contract,
        copy,
        isHandedOver: ({ node: literal }) => insideAny({ node: literal, ranges }),
        node,
        path,
        program,
        scope: context.sourceCode.getScope(node)
      })
      if (verdict) {
        context.report({
          data: {
            destination: destinationOf({ kind: verdict.kind, path }),
            value: String(textOf({ node }) ?? node.value)
          },
          messageId: verdict.kind,
          node
        })
      }
    }
    return {
      JSXText: (node) => {
        if (node.value.trim() !== '') judge({ node })
      },
      Literal: (node) => {
        if (typeof node.value === 'string' || typeof node.value === 'number') judge({ node })
      },
      TemplateLiteral: (node) => {
        if (node.parent?.type !== 'TaggedTemplateExpression' || node.parent.quasi !== node) {
          judge({ node })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'A string or a number lives where its kind belongs, never written in place (harness/literals LIT-01).',
      url: 'docs/code-standards.md#7-no-magic-numbers-or-strings'
    },
    messages: KIND_FIXES,
    schema: [],
    type: 'problem'
  }
}
