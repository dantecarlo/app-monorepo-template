// ---------------------------------------------------------------------------
// hook — the body of the no-force hook, the agent hook of the LAW "A check is
// never forced or skipped" (AGENTS.md), which claude-hook.mjs loads inside
// its one `try` and runs.
//
// It reads the PreToolUse payload on stdin ({ tool_name, tool_input }),
// asks `decide` and prints `hookSpecificOutput.permissionDecision: deny`
// with its reason when the command forces or skips a check. It prints
// nothing for a call it lets through, and never `allow`, so the session's
// own permissions still apply. It spawns nothing and reads no file but its
// own modules.
//
// It fails closed, as the write guard does: a hook that broke would let
// every force and skip through unseen. Stdin that is empty, is not JSON or
// is no JSON object, an engine that cannot load or throws, and a call
// decide cannot read each get one line that denies, naming the problem and
// the one recovery, Claude Code's own `"disableAllHooks": true` in the
// git-ignored `.claude/settings.local.json`. The engine is imported inside a
// `try` of its own; at its top this module imports only the write guard's
// hook-io.mjs and its constants, and one of those that fails to load, or
// this module itself, is refused by claude-hook.mjs.
// ---------------------------------------------------------------------------

import { CRASH_DENY } from '../write-guard/hook-io.constant.mjs'
import { readPayload, readStdin, renderVerdict } from '../write-guard/hook-io.mjs'

const crashLine = ({ error }) =>
  renderVerdict({
    verdict: {
      decision: CRASH_DENY,
      reason:
        `The no-force hook failed (${String(error?.message ?? error)}), so ` +
        'it refuses this call. Fix scripts/agent-harness/no-force/, or set ' +
        '"disableAllHooks": true in .claude/settings.local.json.'
    }
  })

const unreadLine = ({ problem }) =>
  renderVerdict({
    verdict: {
      decision: CRASH_DENY,
      reason:
        `The no-force hook cannot read its payload (${problem}), so it ` +
        'refuses this call. If the owner agrees, set "disableAllHooks": ' +
        'true in the git-ignored .claude/settings.local.json, which ' +
        'switches every Claude Code hook off.'
    }
  })

/**
 * What the hook prints for the stdin `text`: a verdict, one crash line, or
 * nothing. `load` imports the engine.
 */
export const answer = async ({ load, text }) => {
  const { payload, problem } = readPayload({ text })
  if (payload === undefined) return unreadLine({ problem })
  try {
    const { decide } = await load()
    const verdict = decide({ payload })
    return verdict === undefined ? '' : renderVerdict({ verdict })
  } catch (error) {
    return crashLine({ error })
  }
}

/** Judges the call on stdin, and prints its verdict when it has one. */
export const main = async () => {
  try {
    const out = await answer({
      load: () => import('./decide.mjs'),
      text: await readStdin()
    })
    if (out !== '') process.stdout.write(out)
  } catch (error) {
    process.stdout.write(crashLine({ error }))
  }
}
