export const HOOKS_SOURCE = '.agents/hooks.json'

export const CLAUDE_SETTINGS = '.claude/settings.json'

export const CODEX_HOOKS = '.codex/hooks.json'

export const OPENCODE_PLUGINS_DIRECTORY = '.opencode/plugins'

export const SETTINGS_SCHEMA =
  'https://json.schemastore.org/claude-code-settings.json'

export const JSON_INDENT = 2

// docs/model-selection.md; a project overrides it in .claude/settings.local.json.
export const OUTPUT_STYLE = 'Concise'

// The schema is CLOSED, as the agent sources' is: exactly these keys, each
// required, but the events of MATCHER_OPTIONAL may leave the matcher out,
// and the RUNTIME_KEYS are optional, on a PreToolUse hook only.
export const HOOK_KEYS = ['event', 'matcher', 'name', 'script', 'timeout']

export const PRE_TOOL_USE = 'PreToolUse'

export const EVENTS = [PRE_TOOL_USE, 'SessionStart']

export const MATCHER_OPTIONAL = ['SessionStart']

export const CODEX = 'codex'

export const OPENCODE = 'opencode'

export const RUNTIME_KEYS = Object.freeze({
  [CODEX]: ['matcher', 'script'],
  [OPENCODE]: ['plugin']
})

// Codex blocks a call on exit 2 with the reason on stderr.
export const CODEX_REFUSAL_EXIT = 2

// From `.opencode/plugins/` up to the checkout's root.
export const PLUGIN_TO_ROOT = '../..'

export const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

// A repository-relative script under scripts/, with nothing a quoted shell
// argument would end on and no `..` segment.
export const SCRIPT = /^scripts\/(?:[\w.-]+\/)*[\w.-]+\.mjs$/u

export const PARENT_SEGMENT = /(?:^|\/)\.\.(?:\/|$)/u
