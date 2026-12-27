// ---------------------------------------------------------------------------
// The cases of the suggestion of local/no-magic-value (harness/literals
// LIT-23, ./literal-suggestion.detect.mjs), run by ./index.test.mjs through
// `registerLiteralSuggestionCases`.
//
// Each case plants the files it reads, as `settings.literals.sources` and the
// folder listings they make, so the blocks, barrels and constant files it
// searches are the case's own; the contracts are the repository's.
// ---------------------------------------------------------------------------

import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

import { RuleTester } from 'eslint'

import localRules from './index.mjs'
import { LANGUAGE_OPTIONS } from './literal.cases.mjs'
import { CONSTANT_FILE, LITERAL_KIND } from './literal.constant.mjs'
import { SUGGESTION_MESSAGE_ID } from './no-magic-value.constant.mjs'

const RULE = 'no-magic-value'
const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const WEB = 'apps/web/src'
const SCREEN = `${WEB}/screens/Inbox/Inbox.screen.tsx`

// The listing and the sources of a planted tree, by repository path.
const planted = ({ files }) => ({
  literals: {
    constantFilesIn: ({ folder, pattern = CONSTANT_FILE }) =>
      Object.keys(files)
        .filter((path) => posix.dirname(path) === folder)
        .map((path) => posix.basename(path))
        .filter((name) => pattern.test(name)),
    sources: files
  }
})

const BUTTON = {
  [`${WEB}/components/ui/Button/Button.component.tsx`]: '',
  [`${WEB}/components/ui/Button/Button.constant.ts`]: [
    "export const BUTTON_SIZE = { MD: 'md' } as const",
    "export const BUTTON_VARIANT = { GHOST: 'ghost', PRIMARY: 'primary' } as const"
  ].join('\n'),
  [`${WEB}/components/ui/Button/index.ts`]: [
    "export { Button } from '@/components/ui/Button/Button.component'",
    "export { BUTTON_SIZE, BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'"
  ].join('\n')
}

// A block whose two public constants hold one value, and a screen whose own
// constant file holds it once.
const BADGE = {
  [`${WEB}/components/ui/Badge/Badge.component.tsx`]: '',
  [`${WEB}/components/ui/Badge/Badge.constant.ts`]: [
    "export const BADGE_STATUS = { INFO: 'info' } as const",
    "export const BADGE_TONE = { INFO: 'info' } as const"
  ].join('\n'),
  [`${WEB}/components/ui/Badge/index.ts`]: [
    "export { Badge } from '@/components/ui/Badge/Badge.component'",
    "export { BADGE_STATUS, BADGE_TONE } from '@/components/ui/Badge/Badge.constant'"
  ].join('\n'),
  [`${WEB}/screens/Inbox/Inbox.constant.ts`]: "export const INBOX_TONE = 'info'"
}

// A block that keeps a constant out of its barrel, and a screen constant that
// holds the same value.
const FIELD = {
  [`${WEB}/components/ui/Field/Field.component.tsx`]: '',
  [`${WEB}/components/ui/Field/Field.constant.ts`]: "export const FIELD_MASK = 'masked'",
  [`${WEB}/components/ui/Field/index.ts`]: "export { Field } from '@/components/ui/Field/Field.component'"
}

const suggestion = ({ file, name, output }) => ({
  data: { file, name },
  messageId: SUGGESTION_MESSAGE_ID,
  output
})

const BUTTON_CONSTANT = `${WEB}/components/ui/Button/Button.constant.ts`

const SUGGESTION_CASES = {
  invalid: [
    {
      code: [
        "import { Badge } from '@/components/ui/Badge'",
        "import { Button } from '@/components/ui/Button'",
        'export const Inbox = () => (',
        '  <>',
        '    <Button variant="primary" />',
        '    <Badge tone="info" />',
        '  </>',
        ')'
      ].join('\n'),
      errors: [
        {
          messageId: LITERAL_KIND.JSX_PROP,
          suggestions: [
            suggestion({
              file: BUTTON_CONSTANT,
              name: 'BUTTON_VARIANT.PRIMARY',
              output: [
                "import { Badge } from '@/components/ui/Badge'",
                "import { Button } from '@/components/ui/Button'",
                "import { BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'",
                'export const Inbox = () => (',
                '  <>',
                '    <Button variant={BUTTON_VARIANT.PRIMARY} />',
                '    <Badge tone="info" />',
                '  </>',
                ')'
              ].join('\n')
            })
          ]
        },
        { messageId: LITERAL_KIND.JSX_PROP, suggestions: [] }
      ],
      filename: join(REPO_ROOT, SCREEN),
      name: 'suggests the one constant that holds the value, and nothing when two do',
      settings: planted({ files: { ...BUTTON, ...BADGE } })
    },
    {
      code: [
        "import { Field } from '@/components/ui/Field'",
        'export const Inbox = () => <Field mode="masked" />'
      ].join('\n'),
      errors: [{ messageId: LITERAL_KIND.JSX_PROP, suggestions: [] }],
      filename: join(REPO_ROOT, SCREEN),
      name: "searches only the constants a block's barrel re-exports",
      settings: planted({ files: FIELD })
    },
    {
      code: [
        "import { BUTTON_SIZE } from '@/components/ui/Button/Button.constant'",
        "import { Button as Action } from '@/components/ui/Button'",
        'export const Inbox = () => <Action size={BUTTON_SIZE.MD} variant="ghost" />'
      ].join('\n'),
      errors: [
        {
          messageId: LITERAL_KIND.JSX_PROP,
          suggestions: [
            suggestion({
              file: BUTTON_CONSTANT,
              name: 'BUTTON_VARIANT.GHOST',
              output: [
                "import { BUTTON_SIZE, BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'",
                "import { Button as Action } from '@/components/ui/Button'",
                'export const Inbox = () => <Action size={BUTTON_SIZE.MD} variant={BUTTON_VARIANT.GHOST} />'
              ].join('\n')
            })
          ]
        }
      ],
      filename: join(REPO_ROOT, SCREEN),
      name: "resolves a renamed tag through its import, and imports from the block's constant file",
      settings: planted({ files: BUTTON })
    },
    {
      code: [
        "import { Kit } from '@/components/ui/Kit'",
        "import { Trans } from 'next-intl'",
        'export const Inbox = () => (',
        '  <>',
        '    <Kit.Item tone="info" />',
        '    <Trans tone="info" />',
        '  </>',
        ')'
      ].join('\n'),
      errors: [
        {
          messageId: LITERAL_KIND.JSX_PROP,
          suggestions: [
            suggestion({
              file: `${WEB}/screens/Inbox/Inbox.constant.ts`,
              name: 'INBOX_TONE',
              output: [
                "import { Kit } from '@/components/ui/Kit'",
                "import { Trans } from 'next-intl'",
                "import { INBOX_TONE } from '@/screens/Inbox/Inbox.constant'",
                'export const Inbox = () => (',
                '  <>',
                '    <Kit.Item tone={INBOX_TONE} />',
                '    <Trans tone="info" />',
                '  </>',
                ')'
              ].join('\n')
            })
          ]
        },
        {
          messageId: LITERAL_KIND.JSX_PROP,
          suggestions: [
            suggestion({
              file: `${WEB}/screens/Inbox/Inbox.constant.ts`,
              name: 'INBOX_TONE',
              output: [
                "import { Kit } from '@/components/ui/Kit'",
                "import { Trans } from 'next-intl'",
                "import { INBOX_TONE } from '@/screens/Inbox/Inbox.constant'",
                'export const Inbox = () => (',
                '  <>',
                '    <Kit.Item tone="info" />',
                '    <Trans tone={INBOX_TONE} />',
                '  </>',
                ')'
              ].join('\n')
            })
          ]
        }
      ],
      filename: join(REPO_ROOT, SCREEN),
      name: 'a member or a package tag keeps the search of the destination',
      settings: planted({ files: BADGE })
    },
    {
      code: 'export const pageEnd = ({ page }) => page * 20',
      errors: [
        {
          messageId: LITERAL_KIND.NUMBER,
          suggestions: [
            suggestion({
              file: `${WEB}/screens/ItemsDashboard/ItemsDashboard.constant.ts`,
              name: 'PAGE_SIZE',
              output: [
                "import { PAGE_SIZE } from '@/screens/ItemsDashboard/ItemsDashboard.constant'",
                '',
                'export const pageEnd = ({ page }) => page * PAGE_SIZE'
              ].join('\n')
            })
          ]
        }
      ],
      filename: join(REPO_ROOT, `${WEB}/screens/ItemsDashboard/hooks/useItems.hook.ts`),
      name: 'searches the owner path above the destination',
      settings: planted({
        files: {
          [`${WEB}/screens/ItemsDashboard/ItemsDashboard.constant.ts`]: 'export const PAGE_SIZE = 20',
          [`${WEB}/screens/ItemsDashboard/hooks/useItems.constant.ts`]: 'export const POLL_SECONDS = 5'
        }
      })
    },
    {
      code: [
        "import { Button } from '@/components/ui/Button'",
        'export const Inbox = ({ BUTTON_VARIANT }) => <Button tone={BUTTON_VARIANT} variant="primary" />'
      ].join('\n'),
      errors: [{ messageId: LITERAL_KIND.JSX_PROP, suggestions: [] }],
      filename: join(REPO_ROOT, SCREEN),
      name: "offers nothing when the constant's name is bound to something else there",
      settings: planted({ files: BUTTON })
    }
  ],
  valid: []
}

export const registerLiteralSuggestionCases = () => {
  new RuleTester({ languageOptions: LANGUAGE_OPTIONS }).run(
    RULE,
    localRules.rules[RULE],
    SUGGESTION_CASES
  )
}
