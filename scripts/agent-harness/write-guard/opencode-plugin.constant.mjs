// The names OpenCode knows the write guard's plugin and its permission by.
export const PLUGIN_ID = 'agent-harness.write-guard'

export const ACTION = 'write-guard'

// What an evaluation of a permission may answer.
export const EFFECT = Object.freeze({ ASK: 'ask', DENY: 'deny' })

// The hooks both plugins register, by OpenCode's names.
export const EVALUATE = 'evaluate'

export const EXECUTE_BEFORE = 'execute.before'

export const TOOL_SOURCE = 'tool'

export const NO_FOLDER = 'the session names no folder'

export const NO_AGENT = 'the child session names no agent'

export const ASKED = 'The write guard asks before this call.'
