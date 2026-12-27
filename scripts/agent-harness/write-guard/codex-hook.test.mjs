#!/usr/bin/env node
// ---------------------------------------------------------------------------
// codex-hook — the Codex CLI adapter of the write guard, end to end: the
// command `.codex/hooks.json` holds, run through `sh -c` from the session
// folder as Codex 0.174.0 runs a project hook, with a recorded PreToolUse
// payload on stdin (runtime.fixtures.mjs) and the committed policy and
// agent context of this checkout. Codex cannot ask, so the guard's ask is a
// refusal there; every case checks the hook never prints allow or ask,
// which Codex reads as a failed hook and lets the call run.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/codex-hook.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'node:test'

import { gitFreeEnv } from '../../git-free-env.mjs'
import { withScratchTree } from '../../gate/scratch.mjs'
import { readHookSource, renderCodexHooks } from '../hooks-projection.mjs'
import { REPO_ROOT, withCheckout } from './claude-hook.fixtures.mjs'
import { answer } from './codex-hook.mjs'
import { judgeCalls } from './engine.mjs'
import { codexCalls } from './runtime-calls.mjs'
import { atCheckout, CODEX } from './runtime.fixtures.mjs'

const HOOK_BOUND_MS = 15_000
const BLOCKED = 2
const SCRIPT = 'scripts/agent-harness/write-guard/codex-hook.mjs'

const command = (() => {
  const entries = JSON.parse(
    renderCodexHooks({ hooks: readHookSource({ root: REPO_ROOT }) })
  ).hooks.PreToolUse
  const entry = entries.find(({ hooks }) =>
    hooks[0].command.includes(SCRIPT)
  )
  assert.equal(entry.matcher, 'Bash|apply_patch')
  return entry.hooks[0].command
})()

const runCodexHook = ({ cwd = REPO_ROOT, input }) =>
  spawnSync('sh', ['-c', command], {
    cwd,
    encoding: 'utf8',
    env: gitFreeEnv(),
    input,
    timeout: HOOK_BOUND_MS
  })

// What the hook printed, after it exited 0 with nothing on stderr: the
// hookSpecificOutput of a deny, or null. The hook runs from `cwd`, a folder
// of this checkout, as Codex runs it; the payload's paths sit in `root`, a
// scratch checkout with no open SDD change (withCheckout) when the answer
// depends on what no approval covers, so no open change of this one
// decides it.
const verdictOf = ({ cwd, payload, root = REPO_ROOT }) => {
  const run = runCodexHook({
    cwd,
    input: JSON.stringify(atCheckout({ root, value: payload }))
  })
  assert.equal(run.status, 0, run.stderr)
  assert.equal(run.stderr, '')
  if (run.stdout === '') return null
  const output = JSON.parse(run.stdout).hookSpecificOutput
  assert.equal(output.hookEventName, 'PreToolUse')
  assert.equal(output.permissionDecision, 'deny')
  assert.ok(output.permissionDecisionReason.trim() !== '')
  return output
}

test('END TO END: a validator subagent writing into the repository from Bash is refused', () => {
  const output = verdictOf({ payload: CODEX.validatorWrite })
  assert.match(output.permissionDecisionReason, /validator/u)
})

test('END TO END: the main session patching AGENTS.md is refused, because Codex cannot ask', () => {
  withCheckout({
    use: ({ root }) => {
      const output = verdictOf({ payload: CODEX.patchRule, root })
      assert.match(output.permissionDecisionReason, /AGENTS\.md/u)
      assert.match(
        output.permissionDecisionReason,
        /"A rule is not edited to fit the work"/u
      )
      assert.match(
        output.permissionDecisionReason,
        /Codex CLI cannot ask/u
      )
    }
  })
})

test('END TO END: the main session patching a file no rule names, and running git status, gets nothing', () => {
  assert.equal(verdictOf({ payload: CODEX.patchNotes }), null)
  assert.equal(verdictOf({ payload: CODEX.status }), null)
})

test('END TO END: the hook finds the checkout from a session folder below its root', () => {
  withCheckout({
    use: ({ root }) => {
      const output = verdictOf({
        cwd: join(REPO_ROOT, 'docs'),
        payload: CODEX.patchRule,
        root
      })
      assert.match(
        output.permissionDecisionReason,
        /Codex CLI cannot ask/u
      )
    }
  })
})

test('END TO END: a patch that names no file is refused, since the guard cannot read it', () => {
  const output = verdictOf({
    payload: { ...CODEX.patchNotes, tool_input: { command: 'nothing' } }
  })
  assert.match(output.permissionDecisionReason, /names no file path/u)
})

test('END TO END: a patch the main session feeds apply_patch in the shell is read as the tool reads it', () => {
  withCheckout({
    use: ({ root }) => {
      const shellPatch = ({ command }) => ({
        ...CODEX.status,
        tool_input: { command }
      })
      const patch = CODEX.patchRule.tool_input.command
      const refused = verdictOf({
        payload: shellPatch({ command: `apply_patch <<'EOF'\n${patch}EOF` }),
        root
      })
      assert.match(refused.permissionDecisionReason, /AGENTS\.md/u)
      const notes = CODEX.patchNotes.tool_input.command
      assert.equal(
        verdictOf({
          payload: shellPatch({ command: `apply_patch <<'EOF'\n${notes}EOF` }),
          root
        }),
        null
      )
    }
  })
})

test('END TO END: stdin that is not a JSON object is refused', () => {
  ;['', 'not json', '[1]'].forEach((input) => {
    const run = runCodexHook({ input })
    assert.equal(run.status, 0, run.stderr)
    const output = JSON.parse(run.stdout).hookSpecificOutput
    assert.equal(output.permissionDecision, 'deny')
    assert.match(
      output.permissionDecisionReason,
      /cannot read its payload/u
    )
  })
})

test('END TO END: a checkout whose hook script is missing blocks the call with exit 2 and a reason on stderr', () => {
  withScratchTree({
    files: { 'README.md': 'scratch\n' },
    origin: 'https://example.invalid/scratch.git',
    prefix: 'codex-hook-',
    use: ({ root }) => {
      const run = runCodexHook({
        cwd: root,
        input: JSON.stringify(CODEX.status)
      })
      assert.equal(run.status, BLOCKED)
      assert.equal(run.stdout, '')
      assert.match(run.stderr, /refuses this call/u)
    }
  })
})

test('a guard that throws refuses the call, the main session included', async () => {
  const out = await answer({
    judge: () => {
      throw new Error('boom')
    },
    text: JSON.stringify(CODEX.patchNotes)
  })
  const output = JSON.parse(out).hookSpecificOutput
  assert.equal(output.permissionDecision, 'deny')
  assert.match(output.permissionDecisionReason, /failed \(boom\)/u)
})

test('on Windows a PowerShell write of a rule file is refused, though Bash would read another path', () => {
  withCheckout({
    use: ({ root }) => {
      const decided = ({ command, platform }) =>
        judgeCalls({
          calls: codexCalls({
            payload: { ...CODEX.status, cwd: root, tool_input: { command } },
            platform
          }),
          ownRoot: REPO_ROOT
        })?.decision
      ;[
        'Set-Content .\\AGENTS.md x',
        "'x' > .\\AGENTS.md",
        "'x' | Out-File .claude\\settings.json"
      ].forEach((command) => {
        assert.equal(decided({ command, platform: 'win32' }), 'ask', command)
      })
      assert.equal(
        decided({ command: 'git status', platform: 'win32' }),
        undefined
      )
    }
  })
})
