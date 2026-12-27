#!/usr/bin/env node
// ---------------------------------------------------------------------------
// decide, the permission mode — in `bypassPermissions` Claude Code approves
// an ask on an Edit or Write into a `.claude/` folder without a prompt, while
// every other ask still reaches the owner (the live check of the change
// write-guard-bypass-deny). So the guard refuses a file-tool write into
// `.claude/` that it would ask about in that mode, names the routes that do
// prompt, and leaves every other ask, and every other mode, as it was. The
// disk is synthetic (decide.fixtures.mjs, approvals.fixtures.mjs).
//
// Usage:
//   node --test scripts/agent-harness/write-guard/decide.mode.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { hostWith, NESTED } from './approvals.fixtures.mjs'
import { AGENT_CONTEXT, POLICY, REPO, testHost } from './decide.fixtures.mjs'
import { decide } from './decide.mjs'

const BYPASS = 'bypassPermissions'
const SKILL = '.claude\\skills\\sdd\\SKILL.md'
const NOTHING = '—'
const atHome = { ...testHost, homeDir: 'C:\\Users\\me' }

const verdictOf = ({
  agent,
  command,
  filePath,
  host = testHost,
  mode = BYPASS,
  policy = POLICY,
  tool = 'Edit'
}) =>
  decide({
    agentContext: AGENT_CONTEXT,
    host,
    payload: {
      ...(agent === undefined ? {} : { agent_type: agent }),
      cwd: REPO,
      ...(mode === null ? {} : { permission_mode: mode }),
      tool_input:
        command !== undefined
          ? { command }
          : tool === 'NotebookEdit'
            ? { new_source: 'x', notebook_path: filePath }
            : { content: 'x', file_path: filePath },
      tool_name: command === undefined ? tool : 'Bash'
    },
    policy
  })

const decisionOf = ({ ...input }) => verdictOf(input)?.decision ?? NOTHING

test('Given bypass mode, when the main session edits a rule file in a .claude folder, then the guard refuses and names the route that prompts', () => {
  ;['Edit', 'Write', 'NotebookEdit'].forEach((tool) => {
    const found = verdictOf({ filePath: SKILL, tool })
    assert.equal(found?.decision, 'deny', tool)
    assert.match(found.reason, /\.claude\/skills\/\*\*/u)
    assert.match(found.reason, /bypassPermissions/u)
    assert.match(found.reason, /a Bash command/u)
    assert.match(found.reason, /a session outside bypass mode/u)
  })
  assert.equal(
    decisionOf({ agent: 'sdd-steward', filePath: SKILL }),
    'deny'
  )
})

test('Given bypass mode, when the main session edits the user-level settings, then the guard refuses', () => {
  assert.equal(
    decisionOf({
      filePath: 'C:\\Users\\me\\.claude\\settings.json',
      host: atHome
    }),
    'deny'
  )
})

test('Given bypass mode, when the main session writes a rule file outside .claude or through Bash, then the guard asks', () => {
  assert.equal(decisionOf({ filePath: 'AGENTS.md', tool: 'Write' }), 'ask')
  assert.equal(
    decisionOf({ command: 'echo x > .claude/skills/sdd/SKILL.md' }),
    'ask'
  )
})

test('Given bypass mode, when the main session edits a rule file of a worktree under .claude/worktrees, then the guard asks', () => {
  const host = hostWith()
  assert.equal(decisionOf({ filePath: `${NESTED}/AGENTS.md`, host }), 'ask')
  assert.equal(
    decisionOf({
      filePath: `${NESTED}/.claude/skills/sdd/SKILL.md`,
      host
    }),
    'deny'
  )
})

test('Given bypass mode, when a checkout sits inside a .claude folder, or the folder below another, then the guard still refuses', () => {
  const nested = {
    ...testHost,
    isCheckout: ({ dir }) =>
      [REPO, `${REPO}\\.claude\\skills\\sdd`]
        .map((root) => root.replaceAll('\\', '/').toLowerCase())
        .includes(dir.toLowerCase())
  }
  assert.equal(
    decisionOf({ filePath: `${REPO}\\${SKILL}`, host: nested }),
    'deny'
  )
  assert.equal(
    decisionOf({
      filePath: 'apps\\web\\.claude\\x-allowlist.json',
      policy: {
        ruleFiles: [{ glob: '**/*allowlist*.json', what: 'an allowlist' }]
      }
    }),
    'deny'
  )
})

test('Given bypass mode, when the guard cannot judge a file tool call into .claude, then it refuses, and asks about any other', () => {
  const found = verdictOf({ filePath: `${REPO}\\${SKILL}::$DATA` })
  assert.equal(found?.decision, 'deny')
  assert.match(found.reason, /a Bash command/u)
  const broken = { ruleFiles: 'none' }
  assert.equal(decisionOf({ filePath: SKILL, policy: broken }), 'deny')
  assert.equal(decisionOf({ filePath: 'AGENTS.md', policy: broken }), 'ask')
  assert.equal(
    decisionOf({ filePath: SKILL, mode: 'default', policy: broken }),
    'ask'
  )
  assert.equal(
    decisionOf({ filePath: `${NESTED}/AGENTS.md`, policy: broken }),
    'ask'
  )
})

test('Given any mode but bypass, when the main session edits a rule file in a .claude folder, then the guard asks', () => {
  ;[
    'default',
    'plan',
    'acceptEdits',
    'auto',
    'dontAsk',
    'a mode no runtime sends',
    null
  ].forEach((mode) => {
    assert.equal(decisionOf({ filePath: SKILL, mode }), 'ask', mode)
  })
})

test('Given bypass mode, when the main session writes a file in .claude no rule names, then the guard says nothing', () => {
  assert.equal(
    decisionOf({ filePath: '.claude\\launch.json', tool: 'Write' }),
    NOTHING
  )
})
