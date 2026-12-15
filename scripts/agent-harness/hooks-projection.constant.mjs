export const HOOKS_SOURCE = '.agents/hooks.json'

export const CLAUDE_SETTINGS = '.claude/settings.json'

export const SETTINGS_SCHEMA =
  'https://json.schemastore.org/claude-code-settings.json'

export const JSON_INDENT = 2

// docs/model-selection.md; a project overrides it in .claude/settings.local.json.
export const OUTPUT_STYLE = 'Concise'

// The schema is CLOSED, as the agent sources' is: exactly these keys, each
// required, but the events of MATCHER_OPTIONAL may leave the matcher out.
export const HOOK_KEYS = ['event', 'matcher', 'name', 'script', 'timeout']

export const EVENTS = ['PreToolUse', 'SessionStart']

export const MATCHER_OPTIONAL = ['SessionStart']

export const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

// A repository-relative script under scripts/, with nothing a quoted shell
// argument would end on and no `..` segment.
export const SCRIPT = /^scripts\/(?:[\w.-]+\/)*[\w.-]+\.mjs$/u

export const PARENT_SEGMENT = /(?:^|\/)\.\.(?:\/|$)/u
