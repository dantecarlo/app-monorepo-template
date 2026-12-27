// ---------------------------------------------------------------------------
// codex-hook — the Codex CLI adapter of the no-force hook: a PreToolUse hook
// of `.codex/hooks.json` (matcher `Bash`), which
// `pnpm agent-harness:generate` renders from `.agents/hooks.json`. Targets
// Codex CLI 0.174.0 (npm `@openai/codex`).
//
// Codex sends a shell call as tool_name Bash with tool_input.command, which
// write-guard/runtime-calls.mjs reads as the calls the no-force `decide`
// judges. The answer is a deny or nothing, and anything that throws refuses
// the call (write-guard/codex-answer.mjs).
//
// Codex runs the command of `.codex/hooks.json`, which imports this module
// from the root of the session's checkout and calls `main`; it does not run
// when executed directly.
// ---------------------------------------------------------------------------

import {
  codexAnswer,
  runCodexHook
} from '../write-guard/codex-answer.mjs'
import { codexCalls, strongest } from '../write-guard/runtime-calls.mjs'
import { GUARD } from './codex-hook.constant.mjs'
import { decide } from './decide.mjs'

const judgeCodex = ({ payload }) =>
  strongest({
    verdicts: codexCalls({ payload }).map((call) => decide({ payload: call }))
  })

/** What the hook prints for the stdin `text`; tests hand their own judge. */
export const answer = ({ judge = judgeCodex, text }) =>
  codexAnswer({ guard: GUARD, judge, text })

export const main = () => runCodexHook({ guard: GUARD, judge: judgeCodex })
