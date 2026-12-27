// ---------------------------------------------------------------------------
// hook-io — how the body of each agent hook (hook.mjs here and in no-force/)
// reads its PreToolUse payload from stdin and prints its verdict.
//
// A payload is the JSON object on stdin; stdin that is empty, is not JSON or
// is no JSON object is a problem the body refuses. A verdict is printed as
// `hookSpecificOutput`, its decision and its reason.
// ---------------------------------------------------------------------------

import { EVENT, NO_PAYLOAD, NOT_JSON, NOT_OBJECT } from './hook-io.constant.mjs'

/** Everything stdin holds, as text. */
export const readStdin = async () =>
  Buffer.concat(await Array.fromAsync(process.stdin)).toString('utf8')

// The parsed JSON, or the problem that keeps it from being JSON.
const parseJson = ({ text }) => {
  try {
    return { parsed: JSON.parse(text) }
  } catch {
    return { problem: NOT_JSON }
  }
}

/** The payload `text` holds, `{ payload }`, or the `{ problem }` with it. */
export const readPayload = ({ text }) => {
  if (text.trim() === '') return { problem: NO_PAYLOAD }
  const json = parseJson({ text })
  if (json.problem !== undefined) return { problem: json.problem }
  const payload = json.parsed
  return payload !== null &&
    typeof payload === 'object' &&
    !Array.isArray(payload)
    ? { payload }
    : { problem: NOT_OBJECT }
}

/** The line a hook prints for `verdict` ({ decision, reason }). */
export const renderVerdict = ({ verdict }) =>
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: EVENT,
      permissionDecision: verdict.decision,
      permissionDecisionReason: verdict.reason
    }
  })
