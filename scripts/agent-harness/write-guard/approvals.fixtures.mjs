// ---------------------------------------------------------------------------
// approvals.fixtures — the synthetic policy, records and disk the approval
// suites share: a policy that marks the guard's own files `approvable:
// false`, the text of a record and of its change's proposal, and a host
// that reads them from a map instead of the disk.
// ---------------------------------------------------------------------------

import { HOST, POLICY } from './decide.fixtures.mjs'

export const ROOT = 'c:/work/repo'
export const SIBLING = 'c:/work/sibling'
// A worktree nested under ROOT, as Claude Code places one.
export const NESTED = 'c:/work/repo/.claude/worktrees/wt'
export const CHANGE = '2026-12-05-lint'
export const OTHER_CHANGE = '2026-12-05-knip'

const LOCKED_GLOBS = ['.claude/settings*.json', '~/.claude/settings.json']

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

/** The text of a record of `change`, with `overrides` laid over it. */
export const recordText = ({
  change = CHANGE,
  overrides = {},
  ruleFiles = ['eslint.config.mjs']
} = {}) =>
  JSON.stringify({
    approvedBy: 'the owner',
    change,
    date: '2026-12-05',
    ruleFiles,
    words: '2026-12-05: "Yes"',
    ...overrides
  })

export const proposalText = ({ status = 'open' } = {}) =>
  `# Proposal: a change\n\n> **Status:** ${status}\n\n## Why\n`

/**
 * The files of one change folder: its record (text, or none when null)
 * and its proposal, under `folder` of the checkout `root`.
 */
export const changeFiles = ({
  change = CHANGE,
  folder = change,
  record = recordText({ change }),
  root = ROOT,
  status = 'open'
} = {}) => ({
  [`${root}/openspec/changes/${folder}/proposal.md`]: proposalText({
    status
  }),
  ...(record === null
    ? {}
    : { [`${root}/openspec/changes/${folder}/approval.json`]: record })
})

const lowered = ({ path }) =>
  path.replaceAll('\\', '/').replace(/\/+$/u, '').toLowerCase()

/**
 * The decide suites' host, reading `files` (absolute path → text) and
 * treating `folders` and every folder above a file as folders on disk.
 */
export const hostWith = ({ files = {}, folders = [] } = {}) => {
  const texts = new Map(
    Object.entries(files).map(([path, text]) => [lowered({ path }), text])
  )
  const isFolder = ({ path }) => {
    const folder = lowered({ path })
    return (
      folders.some((one) => lowered({ path: one }) === folder) ||
      [...texts.keys()].some((file) => file.startsWith(`${folder}/`))
    )
  }
  return {
    ...HOST,
    isCheckout: ({ dir }) =>
      [ROOT, SIBLING, NESTED].includes(lowered({ path: dir })) ||
      HOST.isCheckout({ dir }),
    isDirectory: isFolder,
    listFolders: ({ path }) => {
      const head = `${lowered({ path })}/`
      const names = [...texts.keys()]
        .filter((file) => file.startsWith(head))
        .map((file) => file.slice(head.length))
        .filter((rest) => rest.includes('/'))
        .map((rest) => rest.slice(0, rest.indexOf('/')))
      return [...new Set(names)].sort()
    },
    readText: ({ path }) => texts.get(lowered({ path })) ?? null
  }
}
