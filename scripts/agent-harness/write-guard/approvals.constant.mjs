import { POLICY } from './decide.constant.mjs'
import { POLICY_FILE } from './policy.constant.mjs'
export const ROOT = 'c:/work/repo'

export const SIBLING = 'c:/work/sibling'

// A worktree nested under ROOT, as Claude Code places one.
export const NESTED = 'c:/work/repo/.claude/worktrees/wt'

export const CHANGE = '2026-12-05-lint'

export const OTHER_CHANGE = '2026-12-05-knip'

export const LOCKED_GLOBS = ['.claude/settings*.json', '~/.claude/settings.json']

export const LOCKED_POLICY = {
  approvals: 'build',
  ruleFiles: [
    {
      approvable: false,
      glob: '.agents/contracts/write-guard.json',
      what: "the write guard's policy"
    },
    ...POLICY.ruleFiles.map((rule) =>
      LOCKED_GLOBS.includes(rule.glob)
        ? { ...rule, approvable: false }
        : rule
    ),
    { glob: 'eslint.config.mjs', what: 'the lint config' },
    { glob: 'eslint-local-rules/**', what: 'a local lint rule' },
    { glob: 'knip.json', what: "the dead-code gate's config" },
    {
      approvable: false,
      glob: '.agents/hooks.json',
      what: 'the hook source of the write guard'
    },
    {
      approvable: false,
      glob: 'scripts/agent-harness/write-guard/**',
      what: 'the code of the write guard'
    }
  ]
}

export const CHANGES_FOLDER = 'openspec/changes'

export const APPROVAL_FILE = 'approval.json'

export const APPROVAL_PLACEHOLDER = `${CHANGES_FOLDER}/<change>/${APPROVAL_FILE}`

export const APPROVAL_CHECK = 'pnpm write-guard:approval'

export const ARCHIVE_FOLDER = 'archive'

export const PROPOSAL_FILE = 'proposal.md'

export const KEYS = Object.freeze([
  'approvedBy',
  'change',
  'date',
  'ruleFiles',
  'words'
])

export const COMMENT_KEY = '$comment'

export const TEXT_KEYS = Object.freeze(['approvedBy', 'words'])

export const DAY = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u

export const STATUS_LINE = /^> \*\*Status:\*\* (?<status>\S.*?)\s*$/u

export const OPEN = 'open'

export const SEPARATOR = '/'

export const WILDCARD = '*'

export const LEAVES_CHECKOUT = /^(?:\/|~|[a-zA-Z]:)/u

export const NOT_SEGMENTS = Object.freeze(['', '.', '..'])

export const APPROVALS_OFF =
  `Approvals are off: the approvals of ${POLICY_FILE} is not build, so no ` +
  'approval record counts, and the owner answers this ask.'

export const HOW =
  'An approved SDD change covers a rule file by listing it in the ' +
  `ruleFiles of ${APPROVAL_PLACEHOLDER}, written only on the owner's yes ` +
  `(.claude/skills/sdd/SKILL.md); \`${APPROVAL_CHECK} <path>\` checks one ` +
  'record.'
