export const LEVEL = Object.freeze({
  ask: 'ask',
  deny: 'deny',
  opaque: 'opaque'
})

export const FINDING_KIND = Object.freeze({
  program: 'program',
  readOnly: 'read-only',
  rule: 'rule',
  surface: 'surface',
  uncertain: 'uncertain',
  variable: 'variable'
})

// What a relative target depends on once a `cd` the guard cannot follow
// has run.
export const UNKNOWN_FOLDER = 'the directory it runs in'

// Claude Code's own folder, at any depth of a path in forward slashes, a
// trailing dot or space of Windows included; and a checkout Claude Code
// places in it, whose own files are not of that folder.
export const CLAUDE_FOLDER = /(?:^|[/:])\.claude[. ]*(?:\/|$)/iu

export const CLAUDE_WORKTREES = /(?<=^|\/)\.claude\/worktrees\/[^/]+\//giu
