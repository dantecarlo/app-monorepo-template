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
// counts as a subagent's. Its engine is imported inside that failure path,
// so a broken guard module never keeps the plugin itself from loading.
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const OWN_ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..'
)

const PLUGIN_ID = 'agent-harness.write-guard'
export const ACTION = 'write-guard'
const ASK = 'ask'
const DENY = 'deny'
const EVALUATE = 'evaluate'
const EXECUTE_BEFORE = 'execute.before'
const TOOL_SOURCE = 'tool'

const NO_FOLDER = 'the session names no folder'
const NO_AGENT = 'the child session names no agent'
const ASKED = 'The write guard asks before this call.'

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
  decision: policed ? DENY : ASK,
  reason:
    `The write guard crashed (${String(error?.message ?? error)}), so it ` +
    (policed
      ? 'refuses this call'
      : `does not let this ${String(tool)} run unasked`) +
    '. Fix scripts/agent-harness/write-guard/.'
})

// The calls one event stands for, and the guard's verdict on them.
const verdictOf = async ({ ctx, event, judge }) => {
  let calls = []
  let policed = true
  try {
    const { OPENCODE_TOOLS, openCodeCalls } = await import(
      './runtime-calls.mjs'
    )
    if (!OPENCODE_TOOLS.includes(event.tool)) return { calls }
    const session = await ctx.session.get({ sessionID: event.sessionID })
    policed = isChild({ session })
    if (policed && typeof event.agent !== 'string') {
      throw new Error(NO_AGENT)
    }
    calls = openCodeCalls({
      agentType: policed ? event.agent : undefined,
      cwd: folderOf({ session }),
      event
    })
    return { calls, verdict: await judge({ calls }) }
  } catch (error) {
    return {
      calls,
      verdict: crashVerdict({ error, policed, tool: event.tool })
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

const askHuman = ({ calls, ctx, event, verdict }) =>
  ctx.permission.assert({
    action: ACTION,
    agent: event.agent,
    metadata: { reason: verdict.reason },
    resources: resourcesOf({ calls, event }),
    save: [],
    sessionID: event.sessionID,
    source: { id: event.id, messageID: event.messageID, type: TOOL_SOURCE }
  })

const raiseToAsk = (evaluation) => {
  if (evaluation.action !== ACTION) return
  const reason = evaluation.metadata?.reason
  Object.assign(evaluation, {
    effect: ASK,
    message: typeof reason === 'string' ? reason : ASKED
  })
}

/** The plugin; tests hand their own `judge`. */
export const writeGuardPlugin = ({ judge = judgeEngine } = {}) => ({
  id: PLUGIN_ID,
  setup: async (ctx) => {
    await ctx.permission.hook(EVALUATE, raiseToAsk)
    await ctx.tool.hook(EXECUTE_BEFORE, async (event) => {
      const { calls, verdict } = await verdictOf({ ctx, event, judge })
      if (verdict === undefined) return
      if (verdict.decision === DENY) throw new Error(verdict.reason)
      await askHuman({ calls, ctx, event, verdict })
    })
  }
})

export default writeGuardPlugin()
