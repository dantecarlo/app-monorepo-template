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

import { relative } from 'node:path'

import {
  classifyLiteral,
  copyScope,
  literalFileScope,
  textOf
} from './literal.detect.mjs'
import { TYPE_KINDS } from './literal.constant.mjs'
import { destinationOf } from './literal-destination.detect.mjs'
import {
  suggestionEdits,
  suggestionOf,
  suggestionPlan
} from './literal-suggestion.detect.mjs'
import { literalsContextFor } from './literals-root.detect.mjs'
import {
  CONTRACT_MESSAGE_ID,
  KIND_FIXES,
  NO_HAND_OVER,
  SUGGESTION_MESSAGE_ID
} from './no-magic-value.constant.mjs'

// The nodes the hand-over entries of the file's config give their rules
// (LIT-29), as source ranges.
const handedRanges = ({ entries, path, program, settings }) =>
  entries
    .flatMap(({ detector }) => detector({ path, program, settings }))
    .map(({ range }) => range)

const insideAny = ({ node, ranges }) =>
  ranges.some(([start, end]) => node.range[0] >= start && node.range[1] <= end)

const toPosix = ({ path }) => path.replaceAll('\\', '/')

/** @type {import('eslint').Rule.RuleModule} */
export const noMagicValue = {
  create(context) {
    const path = context.filename
    const settings = context.settings.literals ?? {}
    const { constantFilesIn, contract, findings, layout, root, sourceAt } = literalsContextFor({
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
      program,
      settings: context.settings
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
        const repoPath = toPosix({ path: relative(root ?? '', path) })
        const destination = destinationOf({
          constantFilesIn,
          contract,
          kind: verdict.kind,
          layout,
          path: repoPath
        })
        context.report({
          data: { destination, value: String(textOf({ node }) ?? node.value) },
          messageId: verdict.kind,
          node,
          suggest: suggestionsFor({ destination, kind: verdict.kind, node, repoPath })
        })
      }
    }
    // The one constant that holds the value, as a suggestion, never an
    // autofix (LIT-23); a literal type gets none.
    const suggestionsFor = ({ destination, kind, node, repoPath }) => {
      const suggestion = TYPE_KINDS.has(kind)
        ? null
        : suggestionOf({
            constantFilesIn,
            destination,
            node,
            path: repoPath,
            program,
            root,
            sourceAt
          })
      const plan =
        suggestion &&
        suggestionPlan({ scope: context.sourceCode.getScope(suggestion.target), suggestion })
      if (!plan) return []
      /** @type {import('eslint').Rule.ReportFixer} */
      const fix = (fixer) =>
        suggestionEdits({ fixer, imported: plan.imported, program, suggestion })
      return [
        {
          data: { file: suggestion.file, name: suggestion.name },
          fix,
          messageId: SUGGESTION_MESSAGE_ID
        }
      ]
    }
    return {
      JSXText: (node) => {
        if (node.value.trim() !== '') judge({ node })
      },
      Literal: (node) => {
        if (typeof node.value === 'string' || typeof node.value === 'number') judge({ node })
      },
      TemplateLiteral: (node) => judge({ node }),
      TSTemplateLiteralType: (node) => judge({ node })
    }
  },
  meta: {
    docs: {
      description:
        'A string or a number lives where its kind belongs, never written in place (harness/literals LIT-01).',
      url: 'docs/literal-recipes.md#no-magic-value'
    },
    hasSuggestions: true,
    messages: KIND_FIXES,
    schema: [],
    type: 'problem'
  }
}
