import { ACTOR_KIND } from './policy.constant.mjs'
export const REPO = 'C:\\work\\repo'

export const SCRATCH = 'C:\\Users\\me\\AppData\\Local\\Temp'

export const POLICY = {
  ruleFiles: [
    { glob: 'AGENTS.md', what: 'the LAWs and the router' },
    { glob: '.claude/skills/**', what: 'a skill' },
    { glob: 'scripts/verify-*', what: 'a gate' },
    { glob: '.agents/contracts/**', what: 'a contract' },
    { glob: 'template.manifest.json', what: 'the manifest' },
    { glob: '.claude/settings*.json', what: 'the hook wiring' },
    { glob: '~/.claude/settings.json', what: 'the user-level settings' }
  ]
}

export const AGENT_CONTEXT = {
  agents: {
    'e2e-author': {
      surface: [
        'apps/mobile/.maestro/',
        'docs/qa/',
        '.claude/skills/e2e/'
      ],
      writes: true
    },
    'sdd-steward': { writes: true },
    validator: { writes: false }
  }
}

// The key each file tool names its target with. A key another tool uses is
// never read: a stray `file_path` beside a NotebookEdit's `notebook_path`
// names nothing that tool writes.
export const TARGET_KEY = Object.freeze({
  Edit: 'file_path',
  NotebookEdit: 'notebook_path',
  Write: 'file_path'
})

export const SHELL_TOOLS = Object.freeze(['Bash', 'PowerShell'])

export const BASH = 'Bash'

export const VERDICT = Object.freeze({ ask: 'ask', deny: 'deny' })

// Well inside the hook's 10 s timeout: a hook that times out lets the call
// through, so a call past this deadline is judged an error instead.
export const DEADLINE_MS = 5000

export const POLICED = [
  ACTOR_KIND.readOnly,
  ACTOR_KIND.surface,
  ACTOR_KIND.unknown
]

// The one permission mode in which Claude Code approves a hook's ask with
// no prompt: on an Edit or Write into a `.claude/` folder (the live check
// of the change write-guard-bypass-deny). Every other ask reaches the owner.
export const BYPASS_MODE = 'bypassPermissions'

// The cases of decide.shell.fixtures.mjs: Git Bash's spelling of the
// scratch folder, a clone inside it, and the `agent` of the main session,
// which carries no agent_type.
export const GIT_BASH_SCRATCH = '/c/Users/me/AppData/Local/Temp'

export const CLONE_IN_SCRATCH = `${SCRATCH}\\verify-clone`

export const MAIN = null

export const SHELL_AGENT_CONTEXT = {
  agents: {
    'codegraph-explorer': { writes: false },
    'e2e-author': {
      surface: ['apps/mobile/.maestro/', 'docs/qa/'],
      writes: true
    },
    'skill-author': { writes: true },
    validator: { writes: false }
  }
}

// The root of the synthetic disk the shell cases read.
export const DISK_ROOT = 'c:/work/repo'
