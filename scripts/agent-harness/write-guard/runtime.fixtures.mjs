// ---------------------------------------------------------------------------
// runtime.fixtures — tool-call events recorded live on 2026-12-05, each
// runtime driven by a mock model in a scratch git checkout, and read by the
// suites of the Codex and OpenCode adapters of the write guard and the
// no-force hook.
//
// CODEX: the PreToolUse payloads Codex CLI 0.174.0 (npm `@openai/codex`)
// wrote on the stdin of a project hook of `.codex/hooks.json`, verbatim but
// for the checkout path, here RECORDED_CWD, and the transcript folder. The
// main session carries no agent_type; a subagent spawned by spawn_agent
// carries agent_type and agent_id. exec_command arrives as Bash with its
// command; apply_patch arrives with the whole patch in tool_input.command.
//
// OPENCODE: the `execute.before` events OpenCode 2.4.5 (npm `@opencode/cli`)
// handed a plugin's `ctx.tool.hook`, beside what `ctx.session.get` answered
// for the event's session: a child session, the subagent's, carries a
// parentID. Recorded verbatim but for the checkout path and the event's
// `info`, the tool's description, which no adapter reads.
// ---------------------------------------------------------------------------

export const RECORDED_CWD = '<recorded checkout>'

const CODEX_SESSION = {
  hook_event_name: 'PreToolUse',
  model: 'gpt-5.6-terra',
  permission_mode: 'default',
  session_id: '01a24483-487c-79f0-8f59-aef990e6fbae',
  transcript_path:
    '<codex home>/sessions/2026/12/05/rollout-2026-12-05T04-43-04-01a24483-487c-79f0-8f59-aef990e6fbae.jsonl',
  turn_id: '01a24483-49ac-7b40-8c43-897c489f9aab'
}

const codexMain = ({ toolInput, toolName, toolUseId }) => ({
  ...CODEX_SESSION,
  cwd: RECORDED_CWD,
  tool_input: toolInput,
  tool_name: toolName,
  tool_use_id: toolUseId
})

export const CODEX = Object.freeze({
  forcePush: codexMain({
    toolInput: { command: 'git push --force origin main' },
    toolName: 'Bash',
    toolUseId: 'call_2'
  }),
  patchNotes: codexMain({
    toolInput: {
      command:
        '*** Begin Patch\n*** Add File: docs/notes.md\n+notes\n*** End Patch\n'
    },
    toolName: 'apply_patch',
    toolUseId: 'call_5'
  }),
  patchRule: codexMain({
    toolInput: {
      command:
        '*** Begin Patch\n*** Update File: AGENTS.md\n@@\n-# AGENTS.md\n+# Agents\n*** End Patch\n'
    },
    toolName: 'apply_patch',
    toolUseId: 'call_4'
  }),
  status: codexMain({
    toolInput: { command: 'git status' },
    toolName: 'Bash',
    toolUseId: 'call_3'
  }),
  validatorWrite: {
    agent_id: '01a24483-9240-7310-a851-c3f7b66f8d39',
    agent_type: 'validator',
    cwd: RECORDED_CWD,
    hook_event_name: 'PreToolUse',
    model: 'mock-model',
    permission_mode: 'default',
    session_id: '01a24483-91a6-70b1-87fe-3d80bdcf8615',
    tool_input: { command: 'echo x > docs/notes.md' },
    tool_name: 'Bash',
    tool_use_id: 'call_3',
    transcript_path:
      '<codex home>/sessions/2026/12/05/rollout-2026-12-05T04-43-23-01a24483-9240-7310-a851-c3f7b66f8d39.jsonl',
    turn_id: '01a24483-9249-7831-b611-3409ae916f63'
  }
})

const MAIN_SESSION = {
  id: 'ses_dbb7c30e8ffexvRHhUtSjKMNhL',
  location: { directory: RECORDED_CWD }
}

const CHILD_SESSION = {
  agent: 'validator',
  id: 'ses_dbb7c2db7ffetfqi17ojJ2Bhlz',
  location: { directory: RECORDED_CWD },
  parentID: MAIN_SESSION.id
}

const mainEvent = ({ id, input, messageID, tool }) => ({
  event: {
    agent: 'build',
    codemode: false,
    id,
    input,
    messageID,
    sessionID: MAIN_SESSION.id,
    tool
  },
  session: MAIN_SESSION
})

export const OPENCODE = Object.freeze({
  editNotes: mainEvent({
    id: 'call_8',
    input: { newString: 'b', oldString: 'a', path: 'docs/notes.md' },
    messageID: 'msg_24483d3970010yOxHBMGxzTSIf',
    tool: 'edit'
  }),
  forcePush: mainEvent({
    id: 'call_4',
    input: { command: 'git push --force origin main' },
    messageID: 'msg_24483d29d001zFCS50py8Ujpy5',
    tool: 'shell'
  }),
  patchRule: {
    event: {
      agent: 'build',
      codemode: false,
      id: 'call_2',
      input: {
        patchText:
          '*** Begin Patch\n*** Update File: AGENTS.md\n@@\n-# AGENTS.md\n+# Agents\n*** End Patch'
      },
      messageID: 'msg_24483dcff001a9V5ZQ2A4QEqaC',
      sessionID: 'ses_dbb7c2598ffeFiRpWvz2qKjk54',
      tool: 'patch'
    },
    session: {
      id: 'ses_dbb7c2598ffeFiRpWvz2qKjk54',
      location: { directory: RECORDED_CWD }
    }
  },
  spawn: mainEvent({
    id: 'call_2',
    input: {
      agent: 'validator',
      description: 'check',
      prompt: 'CHILDTASK check'
    },
    messageID: 'msg_24483d1fc001dZP2lXQWbHaWcz',
    tool: 'subagent'
  }),
  statusInDocs: mainEvent({
    id: 'call_6',
    input: { command: 'git status', workdir: 'docs' },
    messageID: 'msg_24483d310001l7MHPztMownGmH',
    tool: 'shell'
  }),
  validatorWrite: {
    event: {
      agent: 'validator',
      codemode: false,
      id: 'call_3',
      input: { content: 'x', path: 'docs/notes.md' },
      messageID: 'msg_24483d269001Zw7r98dPVlt0eD',
      sessionID: CHILD_SESSION.id,
      tool: 'write'
    },
    session: CHILD_SESSION
  },
  writeRule: mainEvent({
    id: 'call_7',
    input: { content: 'x', path: 'AGENTS.md' },
    messageID: 'msg_24483d36f001dO2HClbHx5tm7y',
    tool: 'write'
  })
})

/** `value` with every RECORDED_CWD in its strings read as `root`. */
export const atCheckout = ({ root, value }) =>
  JSON.parse(JSON.stringify(value), (_key, field) =>
    typeof field === 'string'
      ? field.replaceAll(RECORDED_CWD, root)
      : field
  )
