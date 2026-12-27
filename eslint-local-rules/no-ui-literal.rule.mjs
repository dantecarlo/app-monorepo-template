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

import { relative } from 'node:path'

import { catalogOwnerOf } from './literal-destination.detect.mjs'
import { copyScope, isCopy, textOf } from './literal.detect.mjs'
import { literalsContextFor } from './literals-root.detect.mjs'
import {
  CONTRACT_MESSAGE_ID,
  KEY_PLACE,
  ROOT_SEPARATOR,
  UI_LITERAL_MESSAGE_ID,
  UI_LITERAL_MESSAGES
} from './no-ui-literal.constant.mjs'

// harness/literals LIT-22: where in the catalogs the copy of the file at the
// repository path `path` goes, from the block that owns it.
const keyPlaceOf = ({ contract, layout, path }) => {
  const owner = catalogOwnerOf({ layout, path })
  return owner === null
    ? KEY_PLACE.UNOWNED.replace(
        '{{roots}}',
        Object.keys(contract.sharedKeyRoots)
          .map((root) => `\`${root}\``)
          .join(ROOT_SEPARATOR)
      )
    : KEY_PLACE.OWNED.replace('{{owner}}', owner)
}

/** @type {import('eslint').Rule.RuleModule} */
export const noUiLiteral = {
  create(context) {
    const path = context.filename
    const { contract, findings, layout, root } = literalsContextFor({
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
    const where = keyPlaceOf({
      contract,
      layout,
      path: relative(root ?? '', path).replaceAll('\\', '/')
    })
    const judge = ({ node }) => {
      if (isCopy({ inCopyLayer: copy.inCopyLayer, node })) {
        context.report({
          data: {
            catalogs: contract.catalogs,
            hook: contract.translatorHook,
            text: String(textOf({ node })).trim(),
            where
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
