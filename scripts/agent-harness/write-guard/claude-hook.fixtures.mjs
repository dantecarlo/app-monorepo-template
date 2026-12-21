// ---------------------------------------------------------------------------
// claude-hook.fixtures — what the end-to-end suites of the Claude Code hook
// share: where the hook and this checkout are, a scratch checkout no open
// SDD change of this one reaches, the variable that once
// switched the guard off, the spawn that runs the real hook in this
// process's environment and checks it exits 0, writes nothing on stderr and
// never prints allow, and the PreToolUse payloads of a file tool and of a
// shell tool.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

import { withScratchTree } from '../../gate/scratch.mjs'
import { CHECKOUT_FILES, HOOK, REPO_ROOT } from './claude-hook.constant.mjs'
export {
  GUARD_DIRECTORY,
  HOOK,
  LOADED_MODULES,
  REPO_ROOT,
  RETIRED_GUARD_VARIABLE
} from './claude-hook.constant.mjs'

export const withCheckout = ({ use }) =>
  withScratchTree({
    files: CHECKOUT_FILES,
    prefix: 'write-guard-checkout-',
    use
  })

// What the hook prints, after it exits 0 with nothing on stderr.
export const rawHookOutput = ({ env = {}, hook = HOOK, input }) => {
  const result = spawnSync(process.execPath, [hook], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
    input
  })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, '')
  return result.stdout
}

export const spawnHook = ({ ...call }) => {
  const stdout = rawHookOutput(call)
  assert.ok(!stdout.includes('"allow"'), stdout)
  return stdout === '' ? null : JSON.parse(stdout).hookSpecificOutput
}

export const payloadFor = ({
  agent,
  cwd = REPO_ROOT,
  filePath,
  tool = 'Write'
}) =>
  JSON.stringify({
    ...(agent === undefined ? {} : { agent_type: agent }),
    cwd,
    hook_event_name: 'PreToolUse',
    session_id: 'write-guard-test',
    tool_input:
      tool === 'NotebookEdit'
        ? { new_source: 'x', notebook_path: filePath }
        : { content: 'x', file_path: filePath },
    tool_name: tool
  })

export const shellPayload = ({
  agent,
  command,
  cwd = REPO_ROOT,
  tool = 'Bash'
}) =>
  JSON.stringify({
    ...(agent === undefined ? {} : { agent_type: agent }),
    cwd,
    hook_event_name: 'PreToolUse',
    session_id: 'write-guard-test',
    tool_input: { command },
    tool_name: tool
  })
