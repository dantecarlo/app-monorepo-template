// ---------------------------------------------------------------------------
// opencode-context — a stand-in for the plugin context of OpenCode 2.4.5
// (npm `@opencode/plugin`, its promise API), which the suites of both guards'
// plugins set up a plugin with. It keeps each hook the plugin registers,
// answers `session.get` with a session it is given, and runs
// `permission.assert` through the plugin's own `evaluate` hook, as OpenCode
// does before it prompts; `answer` is the human's reply to a prompt: 'once'
// lets the call run, 'reject' rejects it.
// ---------------------------------------------------------------------------

export const contextFor = ({ answer = 'once', sessions = [] } = {}) => {
  const registered = new Map()
  const prompts = []
  const sessionReads = []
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
