// ---------------------------------------------------------------------------
// codex-hook — the Codex CLI adapter of the write guard: a PreToolUse hook
// of `.codex/hooks.json` (matcher `Bash|apply_patch`), which
// `pnpm agent-harness:generate` renders from `.agents/hooks.json`. Targets
// Codex CLI 0.174.0 (npm `@openai/codex`).
//
// It reads Codex's PreToolUse payload, the Claude Code shape with the
// subagent in agent_type, reads an apply_patch as a Write of each file the
// patch names (runtime-calls.mjs), and asks the engine, which runs the
// write guard's `decide` on each (engine.mjs) with the policy and agent
// context of the checkout it runs from. Codex cannot ask, so an ask is a
// deny there, and a crash refuses the main session too (codex-answer.mjs).
//
// Codex runs the command of `.codex/hooks.json`, which imports this module
// from the root of the session's checkout and calls `main`; it does not run
// when executed directly.
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { codexAnswer, runCodexHook } from './codex-answer.mjs'
import { judgeCalls } from './engine.mjs'
import { codexCalls } from './runtime-calls.mjs'

const OWN_ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..'
)

const GUARD = Object.freeze({
  folder: 'scripts/agent-harness/write-guard/',
  name: 'write guard'
})

const judgeCodex = ({ payload }) =>
  judgeCalls({ calls: codexCalls({ payload }), ownRoot: OWN_ROOT })

/** What the hook prints for the stdin `text`; tests hand their own judge. */
export const answer = ({ judge = judgeCodex, text }) =>
  codexAnswer({ guard: GUARD, judge, text })

export const main = () => runCodexHook({ guard: GUARD, judge: judgeCodex })
