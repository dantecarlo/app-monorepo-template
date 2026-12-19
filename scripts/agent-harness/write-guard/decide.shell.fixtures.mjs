// ---------------------------------------------------------------------------
// decide.shell.fixtures — the synthetic agent context and host the Bash and
// PowerShell suites share, after the CONTEXT of Certifipago's
// enforce-agent-writes test, and the helpers that run one shell command
// through `decide` and read its verdict. The policy is decide.fixtures.mjs's.
// ---------------------------------------------------------------------------

import {
  DISK_ROOT,
  MAIN,
  REPO,
  SCRATCH,
  SHELL_AGENT_CONTEXT
} from './decide.constant.mjs'
import { POLICY } from './decide.fixtures.mjs'
import { decide } from './decide.mjs'
export {
  CLONE_IN_SCRATCH,
  GIT_BASH_SCRATCH,
  MAIN,
  REPO,
  SCRATCH
} from './decide.constant.mjs'

export const shellHost = {
  homeDir: 'C:\\Users\\me',
  isCheckout: ({ dir }) =>
    [
      'c:/work/repo',
      'c:/work/sibling',
      'c:/users/me/appdata/local/temp/verify-clone'
    ].includes(dir.toLowerCase()),
  ownRoot: REPO,
  scratchRoots: [SCRATCH, '/tmp'],
  windows: true
}

// A synthetic disk under the repository, for the cases that read it: what
// exists, which entries are folders, and what a glob matches there.
const files = [
  'AGENTS.md',
  'README.md',
  'package.json',
  'template.manifest.json',
  'docs/a.md',
  'docs/log.md',
  'docs/qa/a.md',
  'scripts/env.sh',
  'scripts/manifest.mjs',
  'scripts/verify-maps.mjs',
  'scripts/gate/scratch.mjs',
  '.claude/settings.json',
  '.claude/skills/sdd/SKILL.md',
  'src/a.ts'
].map((path) => `${DISK_ROOT}/${path}`)
const dirs = [
  '',
  '/docs',
  '/docs/qa',
  '/scripts',
  '/scripts/gate',
  '/.claude',
  '/.claude/skills',
  '/.claude/skills/sdd',
  '/src'
].map((path) => `${DISK_ROOT}${path}`)
const entries = files.concat(dirs)

const lowered = ({ path }) =>
  path.replaceAll('\\', '/').replace(/\/+$/u, '').toLowerCase()

const globRegExp = ({ pattern }) =>
  new RegExp(
    `^${pattern
      .toLowerCase()
      .replace(/[.+^${}()|\\]/gu, '\\$&')
      .replaceAll('*', '[^/]*')
      .replaceAll('?', '[^/]')}$`,
    'u'
  )

export const diskHost = {
  ...shellHost,
  exists: ({ path }) =>
    entries.some((entry) => entry.toLowerCase() === lowered({ path })),
  glob: ({ cwd, pattern }) => {
    const absolute = /^(?:[a-zA-Z]:|\/)/u.test(pattern)
      ? pattern
      : `${cwd}/${pattern}`
    const matcher = globRegExp({ pattern: lowered({ path: absolute }) })
    return entries.filter((entry) => matcher.test(entry.toLowerCase()))
  },
  isDirectory: ({ path }) =>
    dirs.some((dir) => dir.toLowerCase() === lowered({ path }))
}

/** The verdict for one shell command, by `agent` (MAIN for the main session). */
export const shell = ({
  agent = 'validator',
  command,
  cwd = REPO,
  host = shellHost,
  policy = POLICY,
  tool = 'Bash'
}) =>
  decide({
    agentContext: SHELL_AGENT_CONTEXT,
    host,
    payload: {
      ...(agent === MAIN ? {} : { agent_type: agent }),
      cwd,
      tool_input: { command },
      tool_name: tool
    },
    policy
  })

export const decisionOf = ({ ...input }) => shell(input)?.decision ?? '—'
