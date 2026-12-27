// ---------------------------------------------------------------------------
// runtime-calls — reads one tool call of Codex CLI or OpenCode as the Claude
// Code-shaped PreToolUse calls the deciders judge ({ agent_type, cwd,
// tool_name, tool_input }), so the write guard's `decide` and the no-force
// hook's `decide` stay written once for every runtime. Translation only: no
// verdict is taken here.
//
// Codex CLI 0.174.0 already sends that shape for a shell call (tool_name
// Bash, tool_input.command, the folder the call runs in as cwd) and names a
// subagent in agent_type. Its apply_patch sends the patch in
// tool_input.command, read here as one Write of each file the patch names
// (patch-paths.mjs).
//
// OpenCode 2.4.5 hands a plugin { tool, agent, input }: `shell` is Bash, run
// in `workdir` resolved against the session folder; `write` and `edit` are
// Write and Edit of `path`; `patch` is a Write of each file its patchText
// names. A tool outside OPENCODE_TOOLS is no call. The plugin, which can ask
// OpenCode, names the agent of a child session and the session folder.
//
// Neither runtime says which shell runs a command, and on Windows both start
// PowerShell unless a config or the call names another. So there a shell call
// is two, a Bash one and a PowerShell one, and the strongest verdict holds.
//
// A patch that names no file is one Write with an empty path, which `decide`
// refuses to read, so a patch the reader misses is never let through.
// ---------------------------------------------------------------------------

import { resolve } from 'node:path'

import { patchPaths } from './patch-paths.mjs'
import {
  BASH,
  CODEX_PATCH_TOOL,
  EDIT,
  EVENT,
  NO_PATH,
  POWERSHELL,
  VERDICT_RANK,
  WINDOWS,
  WRITE
} from './runtime-calls.constant.mjs'

const writesOf = ({ base, text }) => {
  const paths = typeof text === 'string' ? patchPaths({ text }) : []
  return (paths.length === 0 ? [NO_PATH] : paths).map((path) => ({
    ...base,
    tool_input: { file_path: path },
    tool_name: WRITE
  }))
}

// The call `base`, whose tool_input holds a shell command, once per language
// the command may be in.
const shellCalls = ({ base, platform }) =>
  (platform === WINDOWS ? [BASH, POWERSHELL] : [BASH]).map((tool) => ({
    ...base,
    tool_name: tool
  }))

/** The calls one Codex PreToolUse `payload` stands for. */
export const codexCalls = ({ payload, platform = process.platform }) => {
  if (payload.tool_name === BASH) {
    return shellCalls({ base: payload, platform })
  }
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

const openCodeReaders = Object.freeze({
  edit: ({ base, input }) => fileCall({ base, input, tool: EDIT }),
  patch: ({ base, input }) => writesOf({ base, text: input.patchText }),
  shell: ({ base, cwd, input, platform }) =>
    shellCalls({
      base: {
        ...base,
        cwd: workdirOf({ cwd, input }),
        tool_input: { command: input.command }
      },
      platform
    }),
  write: ({ base, input }) => fileCall({ base, input, tool: WRITE })
})

/** The OpenCode tools whose calls a guard reads. */
export const openCodeTools = Object.freeze(Object.keys(openCodeReaders))

/**
 * The calls one OpenCode `execute.before` event stands for: `agentType` is
 * the agent of a child session, and `cwd` the session folder, which the
 * no-force hook leaves out.
 */
export const openCodeCalls = ({
  agentType,
  cwd,
  event,
  platform = process.platform
}) => {
  const read = Object.hasOwn(openCodeReaders, event.tool)
    ? openCodeReaders[event.tool]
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
  return read({ base, cwd, input, platform })
}

/** The strongest of `verdicts`: a deny, else an ask, else undefined. */
export const strongest = ({ verdicts }) =>
  verdicts.reduce(
    (best, verdict) =>
      verdict !== undefined &&
      (best === undefined || VERDICT_RANK[verdict.decision] > VERDICT_RANK[best.decision])
        ? verdict
        : best,
    undefined
  )
