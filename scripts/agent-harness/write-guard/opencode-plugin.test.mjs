#!/usr/bin/env node
// ---------------------------------------------------------------------------
// opencode-plugin — the OpenCode adapter of the write guard, against the
// `execute.before` events OpenCode 2.4.5 recorded (runtime.fixtures.mjs),
// with the committed policy and agent context of this checkout. The plugin
// runs in a stand-in for OpenCode's plugin context: it keeps the hooks the
// plugin registers, answers `session.get` with the recorded session, and
// runs `permission.assert` through the plugin's own `evaluate` hook, as
// OpenCode does before it prompts. A deny is a thrown error, which OpenCode
// hands the model; an ask is a permission prompt the human answers.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/opencode-plugin.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { REPO_ROOT, withCheckout } from './claude-hook.fixtures.mjs'
import plugin, { writeGuardPlugin } from './opencode-plugin.mjs'
import { atCheckout, OPENCODE } from './runtime.fixtures.mjs'

const ACTION = 'write-guard'

// A stand-in for OpenCode's plugin context. `answer` is the human's reply
// to a prompt: 'once' lets the call run, 'reject' rejects it.
const contextFor = ({ answer = 'once', sessions }) => {
  const registered = new Map()
  const prompts = []
  const sessionReads = []
  /** @type {import('@opencode/plugin').Plugin.Context} */
  const ctx = {
    permission: {
      assert: async (request) => {
        const evaluation = {
          action: request.action,
          agent: request.agent,
          effect: 'allow',
          metadata: request.metadata,
          resources: request.resources,
          sessionID: request.sessionID,
          source: request.source
        }
        await registered.get('permission.evaluate')?.(evaluation)
        if (evaluation.effect === 'allow') return
        prompts.push({ evaluation, request })
        if (evaluation.effect === 'deny' || answer === 'reject') {
          throw new Error(`rejected: ${evaluation.message}`)
        }
      },
      hook: async (name, callback) => {
        registered.set(`permission.${name}`, callback)
      }
    },
    session: {
      get: async ({ sessionID }) => {
        sessionReads.push(sessionID)
        const session = sessions.find(({ id }) => id === sessionID)
        if (session === undefined) throw new Error('session not found')
        return session
      }
    },
    tool: {
      hook: async (name, callback) => {
        registered.set(`tool.${name}`, callback)
      }
    }
  }
  return { ctx, prompts, registered, sessionReads }
}

// Runs `recorded` through a freshly set-up plugin, its paths read in `root`:
// a scratch checkout with no open SDD change (withCheckout) when the answer
// depends on what no approval covers, so no open change of this one
// decides it.
const run = async ({
  answer,
  recorded,
  root = REPO_ROOT,
  sessions,
  under = plugin
}) => {
  const { event, session } = atCheckout({ root, value: recorded })
  const stand = contextFor({ answer, sessions: sessions ?? [session] })
  await under.setup(stand.ctx)
  const before = stand.registered.get('tool.execute.before')
  return { ...stand, outcome: before(event) }
}

test('the plugin has an id and registers the tool hook and the permission hook', async () => {
  assert.equal(typeof plugin.id, 'string')
  const { ctx, registered } = contextFor({ sessions: [] })
  await plugin.setup(ctx)
  assert.deepEqual([...registered.keys()].sort(), [
    'permission.evaluate',
    'tool.execute.before'
  ])
})

test('a validator subagent writing into the repository is refused', async () => {
  const { outcome, prompts } = await run({
    recorded: OPENCODE.validatorWrite
  })
  await assert.rejects(outcome, /validator/u)
  assert.deepEqual(prompts, [])
})

;['writeRule', 'patchRule'].forEach((name) => {
  test(`the main session's ${name} asks the human, and runs once they allow it`, async () => {
    const recorded = OPENCODE[name]
    await withCheckout({
      use: async ({ root }) => {
        const { outcome, prompts } = await run({ recorded, root })
        await outcome
        assert.equal(prompts.length, 1)
        const [{ evaluation, request }] = prompts
        assert.equal(request.action, ACTION)
        assert.equal(request.sessionID, recorded.event.sessionID)
        assert.equal(request.agent, 'build')
        assert.deepEqual(request.source, {
          id: recorded.event.id,
          messageID: recorded.event.messageID,
          type: 'tool'
        })
        assert.deepEqual(request.save, [])
        assert.deepEqual(request.resources, ['AGENTS.md'])
        assert.equal(evaluation.effect, 'ask')
        assert.match(
          evaluation.message,
          /"A rule is not edited to fit the work"/u
        )
      }
    })
  })
})

test("the main session's write of a rule file is rejected when the human says no", async () => {
  await withCheckout({
    use: async ({ root }) => {
      const { outcome } = await run({
        answer: 'reject',
        recorded: OPENCODE.writeRule,
        root
      })
      await assert.rejects(outcome, /rejected: .*AGENTS\.md/u)
    }
  })
})

;['editNotes', 'statusInDocs'].forEach((name) => {
  test(`the main session's ${name} runs with nothing asked`, async () => {
    const { outcome, prompts } = await run({ recorded: OPENCODE[name] })
    await outcome
    assert.deepEqual(prompts, [])
  })
})

test('a tool that writes nothing the guard reads is not looked at', async () => {
  const { outcome, prompts, sessionReads } = await run({
    recorded: OPENCODE.spawn
  })
  await outcome
  assert.deepEqual(prompts, [])
  assert.deepEqual(sessionReads, [])
})

test('a write from a session OpenCode cannot find is refused', async () => {
  const { outcome } = await run({
    recorded: OPENCODE.writeRule,
    sessions: []
  })
  await assert.rejects(outcome, /session not found/u)
})

test('a session with no folder is never read against another: a subagent is refused, the main session asked', async () => {
  const child = OPENCODE.validatorWrite
  const refused = await run({
    recorded: { ...child, session: { ...child.session, location: {} } }
  })
  await assert.rejects(refused.outcome, /names no folder/u)
  const main = OPENCODE.editNotes
  const asked = await run({
    recorded: { ...main, session: { ...main.session, location: {} } }
  })
  await asked.outcome
  assert.match(asked.prompts[0].evaluation.message, /names no folder/u)
})

test('a child session whose event names no agent is refused', async () => {
  const { event, session } = OPENCODE.validatorWrite
  const unnamed = { ...event, agent: undefined }
  const { outcome } = await run({ recorded: { event: unnamed, session } })
  await assert.rejects(outcome, /names no agent/u)
})

test('the permission hook raises only its own action to an ask', async () => {
  const { ctx, registered } = contextFor({ sessions: [] })
  await plugin.setup(ctx)
  const evaluate = registered.get('permission.evaluate')
  const other = { action: 'edit', effect: 'allow', resources: ['x'] }
  await evaluate(other)
  assert.equal(other.effect, 'allow')
  const own = {
    action: ACTION,
    effect: 'allow',
    metadata: { reason: 'why' },
    resources: ['x']
  }
  await evaluate(own)
  assert.deepEqual([own.effect, own.message], ['ask', 'why'])
})

test("a configured deny of the guard's action stays a deny", async () => {
  const { ctx, registered } = contextFor({ sessions: [] })
  await plugin.setup(ctx)
  const denied = {
    action: ACTION,
    effect: 'deny',
    metadata: { reason: 'why' },
    resources: ['x']
  }
  await registered.get('permission.evaluate')(denied)
  assert.deepEqual([denied.effect, denied.message], ['deny', undefined])
})

test('a guard that throws asks the main session and refuses a subagent', async () => {
  const broken = writeGuardPlugin({
    judge: () => {
      throw new Error('boom')
    }
  })
  const main = await run({ recorded: OPENCODE.editNotes, under: broken })
  await main.outcome
  assert.equal(main.prompts.length, 1)
  assert.match(main.prompts[0].evaluation.message, /crashed \(boom\)/u)
  const child = await run({
    recorded: OPENCODE.validatorWrite,
    under: broken
  })
  await assert.rejects(child.outcome, /crashed \(boom\)/u)
  assert.deepEqual(child.prompts, [])
})
