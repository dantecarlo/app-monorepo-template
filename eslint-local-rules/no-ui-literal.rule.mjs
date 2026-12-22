// @ts-check
// ---------------------------------------------------------------------------
// Rule: no-ui-literal (harness/literals LIT-14; code-standards §15)
// User-facing copy comes from the translation catalogs. A view of an app is
// judged by what it shows (a JSX text, a string child, the attributes that
// name or describe an element); a file of the copy layer the literals
// contract names is also judged by the copy it defaults to. These are the
// semantics of Certifipago's rule of this name, with no exempted value. The
// predicate is the classifier's (./literal.detect.mjs), so local/no-magic-value
// leaves exactly what this rule reports.
// ---------------------------------------------------------------------------

import { copyScope, isCopy, textOf } from './literal.detect.mjs'
import { literalsContextFor } from './literals-root.detect.mjs'
import {
  CONTRACT_MESSAGE_ID,
  UI_LITERAL_MESSAGE_ID,
  UI_LITERAL_MESSAGES
} from './no-ui-literal.constant.mjs'

/** @type {import('eslint').Rule.RuleModule} */
export const noUiLiteral = {
  create(context) {
    const path = context.filename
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
    const copy = copyScope({
      copyFolder: layout.folderOf({ id: contract.copyLayer }),
      path
    })
    if (!copy.judged) return {}
    const judge = ({ node }) => {
      if (isCopy({ inCopyLayer: copy.inCopyLayer, node })) {
        context.report({
          data: {
            catalogs: contract.catalogs,
            hook: contract.translatorHook,
            text: String(textOf({ node })).trim()
          },
          messageId: UI_LITERAL_MESSAGE_ID,
          node
        })
      }
    }
    return {
      JSXText: (node) => judge({ node }),
      Literal: (node) => {
        if (typeof node.value === 'string') judge({ node })
      },
      TemplateLiteral: (node) => judge({ node })
    }
  },
  meta: {
    docs: {
      description:
        'User-facing copy comes from the translation catalogs, in every locale (harness/literals LIT-14).',
      url: 'docs/code-standards.md#15-english-everywhere'
    },
    messages: UI_LITERAL_MESSAGES,
    schema: [],
    type: 'problem'
  }
}
