#!/usr/bin/env node
// ---------------------------------------------------------------------------
// claude-hook — the entry of the no-force hook, the agent hook of the LAW
// "A check is never forced or skipped" (AGENTS.md): a PreToolUse hook, wired
// by `.claude/settings.json`, which `pnpm agent-harness:generate` renders
// from `.agents/hooks.json` (matcher `Bash|PowerShell`). hook.mjs is its
// body, and says what it judges and prints.
//
// Claude Code lets a call run when its hook crashes, and an import that fails
// to load crashes a module before any code of it runs. So this file imports
// nothing at its top and holds no constant of its own: it loads the body
// inside one `try`, and its `catch` refuses the call itself, in the words
// below, when the body, or a file the body loads at its top, does not load
// or throws.
//
// Usage (Claude Code runs it):
//   node "${CLAUDE_PROJECT_DIR}/scripts/agent-harness/no-force/claude-hook.mjs"
// ---------------------------------------------------------------------------

// A Node that sets no `main` on import.meta (before 24.2.0) still runs the
// hook: skipping it would let every force through. Only an importer, for
// which it is false, skips it; the tests spawn the hook and import its body.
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
            `The no-force hook could not start (${String(error?.message ?? error)}), ` +
            'so it refuses this call. Fix scripts/agent-harness/no-force/, ' +
            'or, if the owner agrees, set "disableAllHooks": true in the ' +
            'git-ignored .claude/settings.local.json, which switches every ' +
            'Claude Code hook off.'
        }
      })
    )
  }
}
