// ---------------------------------------------------------------------------
// runtime-calls — reads one tool call of Codex CLI or OpenCode as the Claude
// Code-shaped PreToolUse calls the deciders judge ({ agent_type, cwd,
// tool_name, tool_input }), so the write guard's `decide` and the no-force
// hook's `decide` stay written once for every runtime. Translation only: no
// verdict is taken here.
//
// Codex CLI 0.174.0 already sends that shape for a shell call (tool_name
// Bash, tool_input.command) and names a subagent in agent_type. Its
// apply_patch sends the patch in tool_input.command, read here as one Write
// of each file the patch names (patch-paths.mjs).
//
// OpenCode 2.4.5 hands a plugin { tool, agent, input }: `shell` is Bash, run
// in `workdir` resolved against the session folder; `write` and `edit` are
// Write and Edit of `path`; `patch` is a Write of each file its patchText
// names. A tool outside OPENCODE_TOOLS is no call. The plugin, which can ask
// OpenCode, names the agent of a child session and the session folder.
//
// A patch that names no file is one Write with an empty path, which `decide`
// refuses to read, so a patch the reader misses is never let through.
// ---------------------------------------------------------------------------

import { resolve } from 'node:path'

import { patchPaths } from './patch-paths.mjs'

const EVENT = 'PreToolUse'
const BASH = 'Bash'
const EDIT = 'Edit'
const WRITE = 'Write'
const CODEX_PATCH_TOOL = 'apply_patch'
const NO_PATH = ''

const RANK = Object.freeze({ ask: 1, deny: 2 })

const writesOf = ({ base, text }) => {
  const paths = typeof text === 'string' ? patchPaths({ text }) : []
  return (paths.length === 0 ? [NO_PATH] : paths).map((path) => ({
    ...base,
    tool_input: { file_path: path },
    tool_name: WRITE
  }))
}

/** The calls one Codex PreToolUse `payload` stands for. */
export const codexCalls = ({ payload }) => {
  if (payload.tool_name !== CODEX_PATCH_TOOL) return [payload]
  // Each Write replaces the patch's tool_name and tool_input.
  return writesOf({ base: payload, text: payload.tool_input?.command })
}

const workdirOf = ({ cwd, input }) => {
  if (cwd === undefined) return undefined
  const { workdir } = input
  return typeof workdir === 'string' && workdir !== ''
    ? resolve(cwd, workdir)
    : cwd
}

const fileCall = ({ base, input, tool }) => [
  { ...base, tool_input: { file_path: input.path }, tool_name: tool }
]

const OPENCODE_READERS = Object.freeze({
  edit: ({ base, input }) => fileCall({ base, input, tool: EDIT }),
  patch: ({ base, input }) => writesOf({ base, text: input.patchText }),
  shell: ({ base, cwd, input }) => [
    {
      ...base,
      cwd: workdirOf({ cwd, input }),
      tool_input: { command: input.command },
      tool_name: BASH
    }
  ],
  write: ({ base, input }) => fileCall({ base, input, tool: WRITE })
})

/** The OpenCode tools whose calls a guard reads. */
export const OPENCODE_TOOLS = Object.freeze(Object.keys(OPENCODE_READERS))

/**
 * The calls one OpenCode `execute.before` event stands for: `agentType` is
 * the agent of a child session, and `cwd` the session folder, which the
 * no-force hook leaves out.
 */
export const openCodeCalls = ({ agentType, cwd, event }) => {
  const read = Object.hasOwn(OPENCODE_READERS, event.tool)
    ? OPENCODE_READERS[event.tool]
    : undefined
  if (read === undefined) return []
  const base = {
    ...(agentType === undefined ? {} : { agent_type: agentType }),
    cwd,
    hook_event_name: EVENT
  }
  const input =
    event.input !== null && typeof event.input === 'object'
      ? event.input
      : {}
  return read({ base, cwd, input })
}

/** The strongest of `verdicts`: a deny, else an ask, else undefined. */
export const strongest = ({ verdicts }) =>
  verdicts.reduce(
    (best, verdict) =>
      verdict !== undefined &&
      (best === undefined || RANK[verdict.decision] > RANK[best.decision])
        ? verdict
        : best,
    undefined
  )
