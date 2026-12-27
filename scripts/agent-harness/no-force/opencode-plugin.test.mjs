#!/usr/bin/env node
// ---------------------------------------------------------------------------
// opencode-plugin — the OpenCode adapter of the no-force hook, against the
// `execute.before` events OpenCode 2.4.5 recorded
// (write-guard/runtime.fixtures.mjs). The plugin runs in a stand-in for
// OpenCode's plugin context that only keeps the hook it registers: a deny
// is a thrown error, which OpenCode hands the model, and a call let through
// resolves.
//
// Usage:
//   node --test scripts/agent-harness/no-force/opencode-plugin.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { OPENCODE } from '../write-guard/runtime.fixtures.mjs'
import plugin, { noForcePlugin } from './opencode-plugin.mjs'

const beforeOf = async ({ under = plugin } = {}) => {
  const registered = new Map()
  /** @type {import('@opencode/plugin').Plugin.Context} */
  const ctx = {
    tool: {
      hook: async (name, callback) => {
        registered.set(name, callback)
      }
    }
  }
  await under.setup(ctx)
  assert.deepEqual([...registered.keys()], ['execute.before'])
  return registered.get('execute.before')
}

test('the recorded git push --force is refused, naming the LAW', async () => {
  const before = await beforeOf()
  await assert.rejects(
    before(OPENCODE.forcePush.event),
    /A check is never forced or skipped/u
  )
})

test('the recorded git status, a file write and a subagent spawn run', async () => {
  const before = await beforeOf()
  await Promise.all(
    ['statusInDocs', 'writeRule', 'spawn'].map((name) =>
      before(OPENCODE[name].event)
    )
  )
})

test('a shell call with no command is refused, since the hook cannot read it', async () => {
  const before = await beforeOf()
  const { event } = OPENCODE.statusInDocs
  await assert.rejects(
    before({ ...event, input: { workdir: 'docs' } }),
    /cannot read this call/u
  )
})

test('an engine that throws refuses the call', async () => {
  const before = await beforeOf({
    under: noForcePlugin({
      judge: () => {
        throw new Error('boom')
      }
    })
  })
  await assert.rejects(before(OPENCODE.statusInDocs.event), /failed \(boom\)/u)
})
