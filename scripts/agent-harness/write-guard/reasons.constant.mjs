// The longest part of a command a reason quotes.
export const MAX_SHOWN = 120

export const LAW =
  'The LAW "A rule is not edited to fit the work" (AGENTS.md) lets a rule ' +
  'change only when the owner asks for that change, in words, as the request.'

// The one way out no variable gives: Claude Code's own, which switches
// every hook off, the guard's among them.
export const HOOKS_OFF =
  'set "disableAllHooks": true in the git-ignored ' +
  '.claude/settings.local.json, which switches every Claude Code hook off'

export const ADVICE_REPORT = 'Report the change for the caller to make.'

export const ADVICE_SCRATCH =
  'Write probes and logs under the OS temp dir instead (a folder from ' +
  'mktemp -d), or report the change for the caller to make.'

export const APPROVE =
  'Approve only if the owner asked for this edit; otherwise stop, name the ' +
  'rule and what it costs the work, and ask the owner.'
