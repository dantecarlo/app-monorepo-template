#!/usr/bin/env node
// ---------------------------------------------------------------------------
// codex-hook — the Codex CLI adapter of the no-force hook, end to end: the
// command `.codex/hooks.json` holds, run through `sh -c` from this checkout
// as Codex 0.174.0 runs a project hook, with a recorded PreToolUse payload
// on stdin (write-guard/runtime.fixtures.mjs). A force option is refused,
// a plain command gets nothing, and a broken engine refuses.
//
// Usage:
//   node --test scripts/agent-harness/no-force/codex-hook.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { gitFreeEnv } from '../../git-free-env.mjs'
import { readHookSource, renderCodexHooks } from '../hooks-projection.mjs'
import { atCheckout, CODEX } from '../write-guard/runtime.fixtures.mjs'
import { answer } from './codex-hook.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const HOOK_BOUND_MS = 15_000
const SCRIPT = 'scripts/agent-harness/no-force/codex-hook.mjs'

const command = (() => {
  const entries = JSON.parse(
    renderCodexHooks({ hooks: readHookSource({ root: REPO_ROOT }) })
  ).hooks.PreToolUse
  const entry = entries.find(({ hooks }) => hooks[0].command.includes(SCRIPT))
  assert.equal(entry.matcher, 'Bash')
  return entry.hooks[0].command
})()

const outputOf = ({ payload }) => {
  const run = spawnSync('sh', ['-c', command], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    env: gitFreeEnv(),
    input: JSON.stringify(atCheckout({ root: REPO_ROOT, value: payload })),
    timeout: HOOK_BOUND_MS
  })
  assert.equal(run.status, 0, run.stderr)
  assert.equal(run.stderr, '')
  return run.stdout === '' ? null : JSON.parse(run.stdout).hookSpecificOutput
}

test('END TO END: the recorded git push --force is refused, naming the LAW', () => {
  const output = outputOf({ payload: CODEX.forcePush })
  assert.equal(output.hookEventName, 'PreToolUse')
  assert.equal(output.permissionDecision, 'deny')
  assert.match(
    output.permissionDecisionReason,
    /A check is never forced or skipped/u
  )
})

test('END TO END: the recorded git status, and a subagent command with no force, get nothing', () => {
  assert.equal(outputOf({ payload: CODEX.status }), null)
  assert.equal(outputOf({ payload: CODEX.validatorWrite }), null)
})

test('a Bash call with no command is refused, since the hook cannot read it', async () => {
  const out = await answer({
    text: JSON.stringify({ ...CODEX.status, tool_input: {} })
  })
  assert.match(
    JSON.parse(out).hookSpecificOutput.permissionDecisionReason,
    /cannot read this call/u
  )
})

test('an engine that throws refuses the call', async () => {
  const out = await answer({
    judge: () => {
      throw new Error('boom')
    },
    text: JSON.stringify(CODEX.status)
  })
  const output = JSON.parse(out).hookSpecificOutput
  assert.equal(output.permissionDecision, 'deny')
  assert.match(output.permissionDecisionReason, /failed \(boom\)/u)
})
