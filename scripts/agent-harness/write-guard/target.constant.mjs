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

// Claude Code's own folder: `.claude/` at the root of the nearest checkout
// that holds the target, or in the home folder. A checkout Claude Code
// places under `.claude/worktrees/` is read from its own root, so its other
// files are not in it.
export const CLAUDE_FOLDER = '.claude/'
