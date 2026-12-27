export const CODEX_CANNOT_ASK =
  'Codex CLI cannot ask the human before a tool call: its PreToolUse ' +
  'hook only refuses, so this adapter refuses what the guard would have ' +
  'asked about. The owner makes this change, or it runs in a runtime ' +
  'that asks, Claude Code or OpenCode.'
