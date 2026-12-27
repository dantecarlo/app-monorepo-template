#!/usr/bin/env node
// ---------------------------------------------------------------------------
// runtime-calls — the recorded Codex and OpenCode tool calls, each read as
// the Claude Code-shaped calls the deciders judge, and the strongest of
// several verdicts. Pure: nothing here touches the disk.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/runtime-calls.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'

import {
  codexCalls,
  openCodeCalls,
  openCodeTools,
  strongest
} from './runtime-calls.mjs'
import { CODEX, OPENCODE, RECORDED_CWD } from './runtime.fixtures.mjs'

const ASK = { decision: 'ask', reason: 'ask reason' }
const DENY = { decision: 'deny', reason: 'deny reason' }

test('a Codex Bash call is already the shape the deciders read, and passes as it is', () => {
  const platform = 'linux'
  assert.deepEqual(codexCalls({ payload: CODEX.forcePush, platform }), [
    CODEX.forcePush
  ])
  assert.deepEqual(codexCalls({ payload: CODEX.validatorWrite, platform }), [
    CODEX.validatorWrite
  ])
})

test('on Windows a shell call of either runtime is read as Bash and as PowerShell, since neither names its shell', () => {
  const platform = 'win32'
  const command = 'Set-Content .\\AGENTS.md x'
  const payload = { ...CODEX.status, tool_input: { command } }
  assert.deepEqual(codexCalls({ payload, platform }), [
    payload,
    { ...payload, tool_name: 'PowerShell' }
  ])
  const cwd = resolve('/checkout')
  assert.deepEqual(
    openCodeCalls({
      cwd,
      event: { input: { command, workdir: 'docs' }, tool: 'shell' },
      platform
    }).map((call) => [call.tool_name, call.tool_input.command, call.cwd]),
    ['Bash', 'PowerShell'].map((tool) => [tool, command, resolve(cwd, 'docs')])
  )
})

test('a Codex apply_patch is a Write of each file it names, keeping the session, the cwd and the agent', () => {
  const [call, ...rest] = codexCalls({ payload: CODEX.patchRule })
  assert.deepEqual(rest, [])
  assert.equal(call.tool_name, 'Write')
  assert.deepEqual(call.tool_input, { file_path: 'AGENTS.md' })
  assert.equal(call.cwd, RECORDED_CWD)
  assert.equal(call.session_id, CODEX.patchRule.session_id)
  assert.equal(
    codexCalls({ payload: { ...CODEX.patchRule, agent_type: 'validator' } })[0]
      .agent_type,
    'validator'
  )
})

;[
  ['a patch with no header', { command: 'echo hello' }],
  ['a patch that is no text', { command: 3 }],
  ['no patch at all', undefined]
].forEach(([name, toolInput]) => {
  test(`a Codex apply_patch with ${name} is one Write with an empty path, which the write guard refuses to read`, () => {
    assert.deepEqual(
      codexCalls({
        payload: { ...CODEX.patchNotes, tool_input: toolInput }
      }).map(({ tool_input, tool_name }) => ({ tool_input, tool_name })),
      [{ tool_input: { file_path: '' }, tool_name: 'Write' }]
    )
  })
})

test('a file a patch names more than once is one Write', () => {
  const command = [
    '*** Begin Patch',
    '*** Update File: a.md',
    '*** Update File: AGENTS.md',
    '*** Update File: a.md',
    '*** End Patch'
  ].join('\n')
  assert.deepEqual(
    codexCalls({
      payload: { ...CODEX.patchNotes, tool_input: { command } }
    }).map(({ tool_input }) => tool_input.file_path),
    ['a.md', 'AGENTS.md']
  )
})

test('an OpenCode shell call is a Bash call run in its workdir, resolved against the session folder', () => {
  const cwd = resolve('/checkout')
  assert.deepEqual(
    openCodeCalls({
      cwd,
      event: OPENCODE.statusInDocs.event,
      platform: 'linux'
    }),
    [
      {
        cwd: resolve(cwd, 'docs'),
        hook_event_name: 'PreToolUse',
        tool_input: { command: 'git status' },
        tool_name: 'Bash'
      }
    ]
  )
  assert.equal(
    openCodeCalls({ cwd, event: OPENCODE.forcePush.event })[0].cwd,
    cwd
  )
})

test('an OpenCode shell call read with no session folder keeps its command and names no cwd', () => {
  const [call] = openCodeCalls({ event: OPENCODE.statusInDocs.event })
  assert.equal(call.cwd, undefined)
  assert.equal(call.tool_input.command, 'git status')
})

test('OpenCode write and edit are Write and Edit of their path; patch is a Write of each file', () => {
  const cwd = resolve('/checkout')
  const shape = ({ event }) =>
    openCodeCalls({ cwd, event }).map(({ tool_input, tool_name }) => ({
      tool_input,
      tool_name
    }))
  assert.deepEqual(shape(OPENCODE.writeRule), [
    { tool_input: { file_path: 'AGENTS.md' }, tool_name: 'Write' }
  ])
  assert.deepEqual(shape(OPENCODE.editNotes), [
    { tool_input: { file_path: 'docs/notes.md' }, tool_name: 'Edit' }
  ])
  assert.deepEqual(shape(OPENCODE.patchRule), [
    { tool_input: { file_path: 'AGENTS.md' }, tool_name: 'Write' }
  ])
})

test('the agent of a child session is the agent_type of every call it makes', () => {
  const calls = openCodeCalls({
    agentType: 'validator',
    cwd: resolve('/checkout'),
    event: OPENCODE.validatorWrite.event
  })
  assert.deepEqual(
    calls.map(({ agent_type }) => agent_type),
    ['validator']
  )
  assert.ok(
    !Object.hasOwn(
      openCodeCalls({ cwd: '/c', event: OPENCODE.writeRule.event })[0],
      'agent_type'
    )
  )
})

test('an OpenCode tool that writes nothing the guards read is no call', () => {
  assert.deepEqual(openCodeCalls({ cwd: '/c', event: OPENCODE.spawn.event }), [])
  assert.deepEqual(
    openCodeCalls({ cwd: '/c', event: { input: {}, tool: 'read' } }),
    []
  )
  assert.deepEqual([...openCodeTools].sort(), [
    'edit',
    'patch',
    'shell',
    'write'
  ])
})

test('a deny beats an ask, an ask beats nothing, and the first of equals wins', () => {
  assert.equal(strongest({ verdicts: [] }), undefined)
  assert.equal(strongest({ verdicts: [undefined, undefined] }), undefined)
  assert.equal(strongest({ verdicts: [undefined, ASK] }), ASK)
  assert.equal(strongest({ verdicts: [ASK, DENY, undefined] }), DENY)
  const second = { ...DENY, reason: 'second' }
  assert.equal(strongest({ verdicts: [DENY, second] }), DENY)
})
