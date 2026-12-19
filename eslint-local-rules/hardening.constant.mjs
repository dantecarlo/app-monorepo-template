// ---------------------------------------------------------------------------
// What ./hardening.cases.mjs holds every hardening rule to (harness/lint-rules
// LINT-12): a message that names the fix, a fix that leaves nothing to
// report, and a recipe the standards hold and the arch skill points to.
// ---------------------------------------------------------------------------

export const STANDARDS_FILE = 'docs/code-standards.md'

export const ARCH_SKILL_FILE = '.claude/skills/arch/SKILL.md'

// The local rules of the unit, LINT-02 and LINT-04 to LINT-10.
export const HARDENING_LOCAL_RULES = [
  'constant-case',
  'constant-placement',
  'no-inline-directive',
  'no-let',
  'no-loop',
  'single-object-params',
  'test-each-title',
  'type-placement'
]

// The recipe of each check of the unit that is no local rule: a plugin's rule
// (LINT-03) and the sweep (LINT-11).
export const OTHER_RECIPES = {
  'react/jsx-props-no-spreading': `${STANDARDS_FILE}#11-no-jsx-prop-spreading`,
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

export const HEADING = /^#{2,3} (?<title>.+?)\r?$/gmu

// What a heading's anchor leaves out: all but letters, digits, spaces,
// underscores and hyphens.
export const ANCHOR_DROPPED = /[^\p{L}\p{N} _-]/gu
