// ---------------------------------------------------------------------------
// opencode-plugin — the OpenCode adapter of the no-force hook: a server
// plugin for OpenCode 2.4.5 (npm `@opencode/cli`, plugin API of
// `@opencode/plugin` 2.4.5), loaded from `.opencode/plugins/no-force.js`,
// which `pnpm agent-harness:generate` renders from `.agents/hooks.json`.
// The default export is the plain { id, setup } object `Plugin.define`
// returns, so it needs no OpenCode package.
//
// Its `ctx.tool.hook('execute.before')` reads each call as the Bash calls
// the no-force `decide` judges (write-guard/runtime-calls.mjs: OpenCode's
// `shell` tool), and throws the reason of a deny, which rejects the call
// and hands the model the reason. It fails closed: an engine that throws
// or fails to load refuses the call. Its engine is imported inside that
// failure path, so a broken module never keeps the plugin from loading.
// ---------------------------------------------------------------------------

import { CRASH_DENY } from '../write-guard/hook-io.constant.mjs'
import { EXECUTE_BEFORE } from '../write-guard/opencode-plugin.constant.mjs'
import { PLUGIN_ID } from './opencode-plugin.constant.mjs'

const judgeEngine = async ({ payload }) => {
  const { decide } = await import('./decide.mjs')
  return decide({ payload })
}

const verdictOf = async ({ event, judge }) => {
  try {
    const { openCodeCalls, strongest } = await import(
      '../write-guard/runtime-calls.mjs'
    )
    const verdicts = await Promise.all(
      openCodeCalls({ event }).map((payload) => judge({ payload }))
    )
    return strongest({ verdicts })
  } catch (error) {
    return {
      decision: CRASH_DENY,
      reason:
        `The no-force hook failed (${String(error?.message ?? error)}), ` +
        'so it refuses this call. Fix scripts/agent-harness/no-force/.'
    }
  }
}

/** The plugin; tests hand their own `judge`. */
export const noForcePlugin = ({ judge = judgeEngine } = {}) => {
  /** @type {import('@opencode/plugin').Plugin.Plugin} */
  const plugin = {
    id: PLUGIN_ID,
    setup: async (context) => {
      /** @type {import('@opencode/plugin').Plugin.Context} */
      const ctx = context
      await ctx.tool.hook(EXECUTE_BEFORE, async (event) => {
        const verdict = await verdictOf({ event, judge })
        if (verdict !== undefined) throw new Error(verdict.reason)
      })
    }
  }
  return plugin
}

export default noForcePlugin()
