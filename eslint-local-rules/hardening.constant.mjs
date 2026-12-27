// ---------------------------------------------------------------------------
// What ./hardening.cases.mjs holds every hardening rule to (harness/lint-rules
// LINT-12): a message that names the fix, a fix that leaves nothing to
// report, and a recipe the standards hold and the arch skill points to.
// ---------------------------------------------------------------------------

import { USE_TOKEN_MESSAGE_ID } from './index.constant.mjs'
import {
  CONTRACT_MESSAGE_ID,
  SUGGESTION_MESSAGE_ID
} from './no-magic-value.constant.mjs'

export const STANDARDS_FILE = 'docs/code-standards.md'

export const ARCH_SKILL_FILE = '.claude/skills/arch/SKILL.md'

// The local rules of the unit, LINT-02 to LINT-10.
export const HARDENING_LOCAL_RULES = [
  'constant-case',
  'constant-placement',
  'no-inline-directive',
  'no-jsx-spread',
  'no-let',
  'no-loop',
  'single-object-params',
  'test-each-title',
  'type-placement'
]

// The recipe of the check of the unit that is no local rule: the sweep
// (LINT-11).
export const OTHER_RECIPES = {
  'verify:no-force': `${STANDARDS_FILE}#20-lint-severity-ratchet`
}

// A message opens with what to do, and shows the code to write.
export const FIX_FIRST = /^(?:Move|Name|Remove|Rename|Replace|Take)\b/u

export const CODE_SPAN = /`[^`]+`/u

// A finding of each rule that moves code to another file, with the file its
// message names.
export const PLACEMENT_SAMPLES = [
  {
    code: 'const RETRY_LIMIT = 3\nexport const read = () => RETRY_LIMIT',
    filename: 'apps/web/src/helpers/retry.helper.ts',
    rule: 'constant-placement',
    target: 'retry.constant.ts'
  },
  {
    code: 'const LIMIT = 3\nexport const read = () => LIMIT',
    filename: 'scripts/report.mjs',
    rule: 'constant-placement',
    target: 'report.constant.mjs'
  },
  {
    code: 'export interface ICardProps { title: string }',
    filename: 'apps/web/src/components/Card/Card.component.tsx',
    rule: 'type-placement',
    target: 'Card.type.ts'
  }
]

export const WRONG_MARK = '❌ wrong'

export const RIGHT_MARK = '✅ correct'

export const FENCE = /^```[a-z]+\r?\n(?<body>[\s\S]*?)^```/gmu

// The head of a recipe of the literal family (harness/literals LIT-25): the
// file its fence is linted as, then which recipe of which kind it is.
export const RECIPE_HEAD =
  /^\/\/ (?<path>\S+)\r?\n\/\/ (?<mark>❌ wrong|✅ correct): (?<kind>[A-Za-z0-9-]+)\r?\n/u

// The rules of the literal family whose recipes the literal recipes doc
// holds; T34 of the change adds local/no-ui-literal.
export const LITERAL_RECIPE_RULES = ['no-magic-value', 'style-token-values']

// The doc that holds them (the owner's decision of 2026-12-26), where each
// rule's URL points.
export const LITERAL_RECIPES_FILE = 'docs/literal-recipes.md'

// The messages of a literal rule that report no kind of literal: a contract
// that does not hold, and a suggestion's text.
export const NOT_LITERAL_KINDS = new Set([
  CONTRACT_MESSAGE_ID,
  SUGGESTION_MESSAGE_ID,
  USE_TOKEN_MESSAGE_ID
])

// The severity of an error, and what a report with no rule is: a parse error.
export const ERROR_SEVERITY = 2
export const PARSE_ERROR = 'parse'

export const HEADING = /^#{2,3} (?<title>.+?)\r?$/gmu

// What a heading's anchor leaves out: all but letters, digits, spaces,
// underscores and hyphens.
export const ANCHOR_DROPPED = /[^\p{L}\p{N} _-]/gu
