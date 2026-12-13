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
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { withScratchTree } from '../../gate/scratch.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const HOOK = join(HERE, 'claude-hook.mjs')
export const REPO_ROOT = resolve(HERE, '..', '..', '..')
export const GUARD_DIRECTORY = 'scripts/agent-harness/write-guard'
// The modules outside the guard's folder that it loads: its glob reader.
export const LOADED_MODULES = [
  'scripts/manifest.mjs',
  'scripts/manifest-owners.mjs'
]

// The variable that switched the guard off until the owner removed it on
// 2026-11-25 ("if something is used to skip it, it has to be fixed",
// translated from Spanish). The guard reads no environment variable now:
// the cases launch the hook with it set to show it silences nothing.
export const RETIRED_GUARD_VARIABLE = Object.freeze({
  value: 'off',
  variable: 'ATL_WRITE_GUARD'
})

// The checkout a case writes into when its answer depends on what no
// approval covers: a scratch tree with its own `.git`, the rule files the
// cases name and no open SDD change. This checkout's own rule files are
// judged against its live `openspec/changes/`, so an open change whose
// approval lists AGENTS.md would turn such a case's ask into silence.
const CHECKOUT_FILES = Object.freeze({
  '.claude/skills/sdd/SKILL.md': '# sdd\n',
  '.git/HEAD': 'ref: refs/heads/main\n',
  'AGENTS.md': '# AGENTS\n',
  'README.md': '# README\n',
  'scripts/verify-probe.mjs': '\n'
})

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

export const spawnHook = (call) => {
  const stdout = rawHookOutput(call)
  assert.ok(!stdout.includes('"allow"'), stdout)
  return stdout === '' ? null : JSON.parse(stdout).hookSpecificOutput
}

export const payloadFor = ({
  agent,
  cwd = REPO_ROOT,
  filePath,
  permissionMode,
  tool = 'Write'
}) =>
  JSON.stringify({
    ...(agent === undefined ? {} : { agent_type: agent }),
    cwd,
    hook_event_name: 'PreToolUse',
    ...(permissionMode === undefined
      ? {}
      : { permission_mode: permissionMode }),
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
