#!/usr/bin/env node
// ---------------------------------------------------------------------------
// claude-hook — the entry of the write guard's Claude Code hook: a
// PreToolUse hook, wired by `.claude/settings.json`, which
// `pnpm agent-harness:generate` renders from `.agents/hooks.json` (matcher
// `Bash|PowerShell|Edit|Write|NotebookEdit`). hook.mjs is its body, and says
// what it judges and prints.
//
// Claude Code lets a call run when its hook crashes, and an import that fails
// to load crashes a module before any code of it runs. So this file imports
// nothing at its top and holds no constant of its own: it loads the body
// inside one `try`, and its `catch` refuses the call itself, in the words
// below, when the body, or a file the body loads at its top, does not load
// or throws. It has read no payload then, so it cannot tell a subagent from
// the main session, and refuses both. An engine that fails once the body
// runs is the body's own crash path, which still asks the main session.
//
// Usage (Claude Code runs it):
//   node "${CLAUDE_PROJECT_DIR}/scripts/agent-harness/write-guard/claude-hook.mjs"
// ---------------------------------------------------------------------------

// A Node that sets no `main` on import.meta (before 24.2.0) still runs the
// hook: skipping it would let every call through. Only an importer, for
// which it is false, skips it; the tests spawn the hook and never import it.
if (import.meta.main !== false) {
  try {
    const { main } = await import('./hook.mjs')
    await main()
  } catch (error) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason:
            `The write guard could not start (${String(error?.message ?? error)}), ` +
            'so it refuses this call. Fix scripts/agent-harness/write-guard/, ' +
            'or, if the owner agrees, set "disableAllHooks": true in the ' +
            'git-ignored .claude/settings.local.json, which switches every ' +
            'Claude Code hook off.'
        }
      })
    )
  }
}
