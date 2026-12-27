export const POLICY_FILE = '.agents/contracts/write-guard.json'

export const AGENT_CONTEXT_FILE = '.agents/agent-context.json'

// Whether approval records count: `build` honours them, while the harness
// is still being shaped; `stable`, a missing key or any other value reads
// none, so every rule-file write asks. A project /init makes is `stable`
// (scripts/init-project.mjs).
export const APPROVALS_MODE = Object.freeze({
  build: 'build',
  stable: 'stable'
})

export const ACTOR_KIND = Object.freeze({
  main: 'main',
  readOnly: 'read-only',
  surface: 'surface',
  unknown: 'unknown',
  writer: 'writer'
})

// A glob that starts `~/` names a file of the home folder, matched against
// the path relative to it; every other glob is read relative to a checkout.
export const HOME_PREFIX = '~/'

// A `.git` below a checkout root moves the root every glob is read from, so
// it is a rule path whatever the policy lists. It is not a policy entry,
// so no edit of the policy can drop it.
export const GIT_RULE = Object.freeze({
  glob: '**/.git',
  what: 'a .git file or folder, which moves the root every rule glob is read from'
})

export const GIT_SEGMENT = /(?:^|\/)\.git(?:\/|$)/iu

// An approval record lets the guard skip asking about the rule files it
// lists (approvals.mjs), so it is a rule file whatever the policy lists, and
// no approval covers it. `pnpm run init` prunes `openspec/changes/**`, so a
// policy entry for it would match no file in a project made from the
// template.
export const APPROVAL_RULE = Object.freeze({
  approvable: false,
  glob: 'openspec/changes/**/approval.json',
  what: 'an approval record, which lets the write guard skip asking about the rule files it lists'
})

export const ENGINE_RULES = Object.freeze([APPROVAL_RULE])

// A change folder itself, written whole by a shell command (created,
// copied, moved, poured into, extracted into or removed), could place an
// approval record its file glob never sees by name: a record built outside
// the checkout, or one moved back out of the archive. So the folder holds
// one, whatever it holds on disk. The archive folder grants nothing, and a
// folder inside a change cannot hold a record the guard reads.
export const CHANGE_FOLDER_RULE = Object.freeze({
  approvable: false,
  glob: 'openspec/changes/*',
  what: 'an SDD change folder, where a folder written whole could place an approval record'
})

export const ARCHIVE_FOLDER = 'openspec/changes/archive'
