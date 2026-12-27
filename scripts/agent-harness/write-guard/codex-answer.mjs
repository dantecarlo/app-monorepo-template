// ---------------------------------------------------------------------------
// codex-answer — what a Codex CLI PreToolUse hook of this harness prints,
// shared by the Codex adapters of the write guard and of the no-force hook.
// Each hands it its `judge`, which takes the payload and returns a verdict
// ({ decision: 'deny' | 'ask', reason }) or undefined.
//
// Codex CLI 0.174.0, read from its binary and checked live on 2026-12-05,
// blocks a call on exactly two answers: `permissionDecision: "deny"` with a
// non-empty reason in hookSpecificOutput, or exit code 2 with the reason on
// stderr. It lets the call RUN on everything else, `ask` and `allow`
// included (it marks the hook failed), on a crash, on output that is not
// JSON and on a timeout. So this module only ever prints a deny or nothing:
//
//   - a deny of the judge is printed as it is;
//   - an ask is printed as a deny, its reason followed by CODEX_CANNOT_ASK,
//     since an ask Codex cannot raise would let the call run unasked;
//   - stdin that is empty, is not JSON or is no JSON object is refused;
//   - a judge that throws is refused, the main session included, and so is
//     anything else that throws while the hook runs.
//
// A module that fails to load never reaches this file: the command of
// `.codex/hooks.json` (hooks-projection.mjs) exits 2 then.
// ---------------------------------------------------------------------------

import { CODEX_CANNOT_ASK } from './codex-answer.constant.mjs'
import { CRASH_ASK, CRASH_DENY } from './hook-io.constant.mjs'
import { readPayload, readStdin, renderVerdict } from './hook-io.mjs'
export { CODEX_CANNOT_ASK } from './codex-answer.constant.mjs'

const denyLine = ({ reason }) =>
  renderVerdict({ verdict: { decision: CRASH_DENY, reason } })

const crashLine = ({ error, guard }) =>
  denyLine({
    reason:
      `The ${guard.name} failed (${String(error?.message ?? error)}), so ` +
      `it refuses this call. Fix ${guard.folder}.`
  })

// The line for the judge's verdict on `payload`, or nothing.
const verdictLine = async ({ judge, payload }) => {
  const verdict = await judge({ payload })
  if (verdict === undefined) return ''
  return denyLine({
    reason:
      verdict.decision === CRASH_ASK
        ? `${verdict.reason} ${CODEX_CANNOT_ASK}`
        : verdict.reason
  })
}

/**
 * What the hook prints for the stdin `text`: one deny line, or nothing.
 * `guard` names the hook ({ name, folder }) in the reasons it writes.
 */
export const codexAnswer = async ({ guard, judge, text }) => {
  const { payload, problem } = readPayload({ text })
  if (payload === undefined) {
    return denyLine({
      reason:
        `The ${guard.name} cannot read its payload (${problem}), so it ` +
        'refuses this call.'
    })
  }
  try {
    return await verdictLine({ judge, payload })
  } catch (error) {
    return crashLine({ error, guard })
  }
}

/** Reads stdin, and prints what codexAnswer gives for it. */
export const runCodexHook = async ({ guard, judge }) => {
  try {
    const out = await codexAnswer({ guard, judge, text: await readStdin() })
    if (out !== '') process.stdout.write(out)
  } catch (error) {
    process.stdout.write(crashLine({ error, guard }))
  }
}
