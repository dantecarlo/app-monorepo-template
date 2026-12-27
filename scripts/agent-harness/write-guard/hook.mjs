// ---------------------------------------------------------------------------
// hook — the body of the write guard's Claude Code hook, which claude-hook.mjs
// loads inside its one `try` and runs.
//
// It reads the PreToolUse payload on stdin ({ agent_type, cwd, tool_name,
// tool_input }), the policy and the agent context of the checkout it runs
// from (`${CLAUDE_PROJECT_DIR}`, the main checkout), asks `decide`, and
// prints `hookSpecificOutput.permissionDecision` with its reason. It prints
// nothing when the guard has nothing to say, and never `allow`, so the
// session's own permissions still apply. Stdin that is empty, is not JSON
// or is no JSON object is refused, with a reason that names the one
// recovery below: it names no agent, so the guard cannot tell a read-only
// agent from the main session. It spawns nothing and reads no network.
//
// No environment variable switches it off. The engine is imported inside a
// `try` of its own, so an engine that fails to load or throws still refuses
// a subagent and asks the main session: the payload says which is calling.
// At its top this module imports only hook-io.mjs and its own constants; one
// of those that fails to load, and this module itself, is refused by
// claude-hook.mjs. The one way out is Claude Code's own:
// `"disableAllHooks": true` in the git-ignored `.claude/settings.local.json`,
// which the crash reason names.
// ---------------------------------------------------------------------------

import { CRASH_ASK, CRASH_DENY } from './hook-io.constant.mjs'
import { readPayload, readStdin, renderVerdict } from './hook-io.mjs'
import { OWN_ROOT } from './hook.constant.mjs'

// A payload the hook cannot read names no agent, so it is refused: the
// guard cannot tell a read-only agent from the main session.
const unreadVerdict = ({ problem }) => ({
  decision: CRASH_DENY,
  reason:
    `The write guard cannot read its payload (${problem}), so it refuses ` +
    'this call. If the owner agrees, set "disableAllHooks": true in the ' +
    'git-ignored .claude/settings.local.json, which switches every Claude ' +
    'Code hook off.'
})

const engineVerdict = async ({ payload }) => {
  const { decide } = await import('./decide.mjs')
  const { liveHost } = await import('./paths.mjs')
  const { loadGuardFiles } = await import('./policy.mjs')
  return decide({
    ...loadGuardFiles({ root: OWN_ROOT }),
    host: liveHost({ ownRoot: OWN_ROOT }),
    payload
  })
}

const crashVerdict = ({ error, payload }) => ({
  decision:
    typeof payload.agent_type === 'string' ? CRASH_DENY : CRASH_ASK,
  reason:
    `The write guard crashed (${String(error?.message ?? error)}), so it ` +
    `does not let this ${String(payload.tool_name)} run unasked. Fix ` +
    'scripts/agent-harness/write-guard/, or, if the owner agrees, set ' +
    '"disableAllHooks": true in the git-ignored .claude/settings.local.json, ' +
    'which switches every Claude Code hook off.'
})

// The engine's verdict, or the crash path's when the engine throws.
const verdictOf = async ({ payload }) => {
  try {
    return await engineVerdict({ payload })
  } catch (error) {
    return crashVerdict({ error, payload })
  }
}

/** Judges the call on stdin, and prints its verdict when it has one. */
export const main = async () => {
  const { payload, problem } = readPayload({ text: await readStdin() })
  if (payload === undefined) {
    process.stdout.write(renderVerdict({ verdict: unreadVerdict({ problem }) }))
    return
  }
  const verdict = await verdictOf({ payload })
  if (verdict !== undefined) {
    process.stdout.write(renderVerdict({ verdict }))
  }
}
