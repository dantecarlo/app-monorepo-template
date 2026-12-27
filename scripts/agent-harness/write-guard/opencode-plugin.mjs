// ---------------------------------------------------------------------------
// opencode-plugin — the OpenCode adapter of the write guard: a server plugin
// for OpenCode 2.4.5 (npm `@opencode/cli`, plugin API of `@opencode/plugin`
// 2.4.5), loaded from `.opencode/plugins/write-guard.js`, which
// `pnpm agent-harness:generate` renders from `.agents/hooks.json`. The
// default export is the plain { id, setup } object `Plugin.define` returns,
// so it needs no OpenCode package.
//
// `setup` registers two hooks:
//
//   - `ctx.tool.hook('execute.before')` reads each call of the tools of
//     runtime-calls.mjs (shell, write, edit, patch) as the calls the write
//     guard's `decide` judges (engine.mjs). The session OpenCode names
//     (`ctx.session.get`) gives the folder the call runs in and whether it
//     is a child session, a subagent's, whose agent is then the agent_type
//     `decide` polices. A deny throws, which rejects the call and hands
//     the model the reason. An ask raises a permission prompt through
//     `ctx.permission.assert` with the action ACTION, saving nothing, so an
//     "always" answer approves this call only.
//   - `ctx.permission.hook('evaluate')` turns every evaluation of ACTION
//     into an ask carrying the guard's reason, so no permission rule of the
//     configuration can approve it in advance; a configured deny of ACTION
//     stays a deny.
//
// It fails closed as the Claude Code adapter does: a guard that throws,
// a module that fails to load and a session OpenCode cannot read refuse a
// subagent and ask the main session; until the session is read, the call
// counts as a subagent's. At its top it imports only constants, and its
// engine inside that failure path, so a broken guard module never keeps the
// plugin itself from loading.
// ---------------------------------------------------------------------------

import { EventEmitter } from 'node:events'

import { CRASH_ASK, CRASH_DENY } from './hook-io.constant.mjs'
import { OWN_ROOT } from './hook.constant.mjs'
import {
  ACTION,
  ASKED,
  EFFECT,
  EVALUATE,
  EXECUTE_BEFORE,
  NO_AGENT,
  NO_FOLDER,
  PLUGIN_ID,
  TOOL_SOURCE
} from './opencode-plugin.constant.mjs'
export { ACTION } from './opencode-plugin.constant.mjs'

const judgeEngine = async ({ calls }) => {
  const { judgeCalls } = await import('./engine.mjs')
  return judgeCalls({ calls, ownRoot: OWN_ROOT })
}

const folderOf = ({ session }) => {
  const directory = session?.location?.directory
  if (typeof directory !== 'string' || directory === '') {
    throw new Error(NO_FOLDER)
  }
  return directory
}

const isChild = ({ session }) =>
  typeof session?.parentID === 'string' && session.parentID !== ''

const crashVerdict = ({ error, policed, tool }) => ({
  decision: policed ? CRASH_DENY : CRASH_ASK,
  reason:
    `The write guard crashed (${String(error?.message ?? error)}), so it ` +
    (policed
      ? 'refuses this call'
      : `does not let this ${String(tool)} run unasked`) +
    '. Fix scripts/agent-harness/write-guard/.'
})

// The calls one event stands for, and the guard's verdict on them. Until the
// session is read, `read` counts the call as a subagent's.
const verdictOf = async ({ event, judge, session: sessions }) => {
  const read = { calls: [], policed: true }
  try {
    const { openCodeCalls, openCodeTools } = await import(
      './runtime-calls.mjs'
    )
    if (!openCodeTools.includes(event.tool)) return { calls: read.calls }
    const session = await sessions.get({ sessionID: event.sessionID })
    read.policed = isChild({ session })
    if (read.policed && typeof event.agent !== 'string') {
      throw new Error(NO_AGENT)
    }
    read.calls = openCodeCalls({
      agentType: read.policed ? event.agent : undefined,
      cwd: folderOf({ session }),
      event
    })
    return { calls: read.calls, verdict: await judge({ calls: read.calls }) }
  } catch (error) {
    return {
      calls: read.calls,
      verdict: crashVerdict({ error, policed: read.policed, tool: event.tool })
    }
  }
}

// What the prompt names: each file or command the call writes with.
const resourcesOf = ({ calls, event }) => {
  const named = calls.map(({ tool_input: input }) =>
    String(input.file_path ?? input.command)
  )
  return named.length === 0 ? [String(event.tool)] : [...new Set(named)]
}

const askHuman = ({ calls, event, permission, verdict }) =>
  permission.assert({
    action: ACTION,
    agent: event.agent,
    metadata: { reason: verdict.reason },
    resources: resourcesOf({ calls, event }),
    save: [],
    sessionID: event.sessionID,
    source: { id: event.id, messageID: event.messageID, type: TOOL_SOURCE }
  })

// Every evaluation of the guard's own action asks, so no rule of a config
// approves it in advance; one a config denies stays denied.
const raiseToAsk = ({ evaluation }) => {
  if (evaluation.action !== ACTION || evaluation.effect === EFFECT.DENY) return
  const reason = evaluation.metadata?.reason
  Object.assign(evaluation, {
    effect: EFFECT.ASK,
    message: typeof reason === 'string' ? reason : ASKED
  })
}

// What OpenCode calls for each evaluation. It hands over the evaluation to be
// changed in place, so Node's emitter carries the same object to the listener,
// and a listener that throws throws in OpenCode's call.
const evaluateHook = () => {
  const evaluations = new EventEmitter()
  evaluations.on(EVALUATE, (evaluation) => raiseToAsk({ evaluation }))
  return evaluations.emit.bind(evaluations, EVALUATE)
}

/** The plugin; tests hand their own `judge`. */
export const writeGuardPlugin = ({ judge = judgeEngine } = {}) => ({
  id: PLUGIN_ID,
  setup: async ({ permission, session, tool }) => {
    await permission.hook(EVALUATE, evaluateHook())
    await tool.hook(EXECUTE_BEFORE, async ({ ...event }) => {
      const { calls, verdict } = await verdictOf({ event, judge, session })
      if (verdict === undefined) return
      if (verdict.decision === CRASH_DENY) throw new Error(verdict.reason)
      await askHuman({ calls, event, permission, verdict })
    })
  }
})

export default writeGuardPlugin()
