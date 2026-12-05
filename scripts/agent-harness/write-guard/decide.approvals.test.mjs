#!/usr/bin/env node
// ---------------------------------------------------------------------------
// decide.approvals — the guard's decision when an open SDD change holds the
// owner's approval: a rule file it lists is judged as any other path, for
// the file tools, Bash and PowerShell; what no approval covers still asks;
// a read-only agent is still refused; and every ask says how an approval
// bears on the file. The disk is synthetic (approvals.fixtures.mjs).
//
// Usage:
//   node --test scripts/agent-harness/write-guard/decide.approvals.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  CHANGE,
  changeFiles,
  hostWith,
  LOCKED_POLICY,
  recordText,
  ROOT,
  SIBLING
} from './approvals.fixtures.mjs'
import { AGENT_CONTEXT } from './decide.fixtures.mjs'
import { decide } from './decide.mjs'

const REPO = 'C:\\work\\repo'
const NOTHING = '—'

const verdictOf = ({
  agent,
  command,
  files = changeFiles(),
  filePath,
  shell = 'Bash',
  tool = 'Write'
}) =>
  decide({
    agentContext: AGENT_CONTEXT,
    host: hostWith({ files }),
    payload: {
      ...(agent === undefined ? {} : { agent_type: agent }),
      cwd: REPO,
      tool_input:
        command !== undefined
          ? { command }
          : tool === 'NotebookEdit'
            ? { new_source: 'x', notebook_path: filePath }
            : { content: 'x', file_path: filePath },
      tool_name: command === undefined ? tool : shell
    },
    policy: LOCKED_POLICY
  })

const decisionOf = (input) => verdictOf(input)?.decision ?? NOTHING

const listing = ({ ruleFiles }) =>
  changeFiles({ record: recordText({ ruleFiles }) })

// -- an approval lets a listed rule file through --------------------------------
test('Given an open approval that lists a rule file, when the main session writes it, then the guard says nothing', () => {
  assert.equal(decisionOf({ filePath: 'eslint.config.mjs' }), NOTHING)
  assert.equal(
    decisionOf({ files: {}, filePath: 'eslint.config.mjs' }),
    'ask'
  )
})

test('Given an open approval glob, when a writer edits a rule file it matches, then the guard says nothing', () => {
  assert.equal(
    decisionOf({
      agent: 'sdd-steward',
      files: listing({ ruleFiles: ['eslint-local-rules/**'] }),
      filePath: 'eslint-local-rules\\no-x.mjs',
      tool: 'Edit'
    }),
    NOTHING
  )
})

test('an unlisted agent and NotebookEdit are covered the same way', () => {
  assert.equal(
    decisionOf({
      agent: 'general-purpose',
      filePath: 'eslint.config.mjs',
      tool: 'NotebookEdit'
    }),
    NOTHING
  )
})

test('Given an open approval, when Bash edits a listed rule file in place, then the guard says nothing', () => {
  assert.equal(
    decisionOf({ command: "sed -i 's/a/b/' eslint.config.mjs" }),
    NOTHING
  )
  assert.equal(
    decisionOf({ command: 'echo x > eslint.config.mjs' }),
    NOTHING
  )
})

test('Given an open approval, when the main session writes a rule file it does not list, then the guard asks', () => {
  assert.equal(decisionOf({ filePath: 'AGENTS.md' }), 'ask')
  assert.equal(decisionOf({ command: 'echo x > AGENTS.md' }), 'ask')
})

test('Given an open approval, when a surface agent writes a listed rule file outside its surface, then the guard refuses', () => {
  assert.equal(
    decisionOf({ agent: 'e2e-author', filePath: 'eslint.config.mjs' }),
    'deny'
  )
})

test('a surface agent writes a listed rule file inside its surface unasked', () => {
  assert.equal(
    decisionOf({
      agent: 'e2e-author',
      files: listing({ ruleFiles: ['.claude/skills/e2e/**'] }),
      filePath: '.claude/skills/e2e/SKILL.md'
    }),
    NOTHING
  )
})

test('Given an open approval that lists a rule file, when a read-only agent writes it, then the guard refuses', () => {
  assert.equal(
    decisionOf({ agent: 'validator', filePath: 'eslint.config.mjs' }),
    'deny'
  )
  assert.equal(
    decisionOf({
      agent: 'validator',
      command: 'echo x > eslint.config.mjs'
    }),
    'deny'
  )
})

// -- what no approval covers ----------------------------------------------------
test('Given an open approval, when the main session writes an approval record, then the guard asks', () => {
  for (const filePath of [
    `openspec/changes/${CHANGE}/approval.json`,
    'openspec/changes/2026-12-05-other/approval.json',
    `openspec/changes/archive/${CHANGE}/approval.json`
  ]) {
    assert.equal(decisionOf({ filePath }), 'ask', filePath)
  }
})

test('Given an open approval glob over a folder, when Bash removes the folder whole, then the guard asks', () => {
  const files = {
    ...listing({ ruleFiles: ['eslint-local-rules/**'] }),
    [`${ROOT}/eslint-local-rules/no-x.mjs`]: 'export default {}'
  }
  assert.equal(
    decisionOf({ command: 'rm -r eslint-local-rules', files }),
    'ask'
  )
  assert.equal(
    decisionOf({ command: 'rm eslint-local-rules/no-x.mjs', files }),
    NOTHING
  )
})

// -- which approvals grant ------------------------------------------------------
test('Given an approval in an archived change, when the main session writes a file it lists, then the guard asks', () => {
  assert.equal(
    decisionOf({
      files: changeFiles({ folder: `archive/${CHANGE}` }),
      filePath: 'eslint.config.mjs'
    }),
    'ask'
  )
})

test('an approval whose change is no longer open asks', () => {
  assert.equal(
    decisionOf({
      files: changeFiles({ status: 'discarded — 2026-12-05, dropped' }),
      filePath: 'eslint.config.mjs'
    }),
    'ask'
  )
})

test('Given an approval in another checkout, when the main session writes the same rule file here, then the guard asks', () => {
  const files = changeFiles({ root: SIBLING })
  assert.equal(decisionOf({ files, filePath: 'eslint.config.mjs' }), 'ask')
  assert.equal(
    decisionOf({
      files,
      filePath: 'C:\\work\\sibling\\eslint.config.mjs'
    }),
    NOTHING
  )
})

// -- a command the guard cannot read ---------------------------------------------
test('Given an open approval, when Bash runs an unknown program that names only listed rule files, then the guard says nothing', () => {
  assert.equal(
    decisionOf({ command: 'frobnicate eslint.config.mjs' }),
    NOTHING
  )
})

test('Given an open approval, when Bash runs an unknown program that names a listed and an unlisted rule file, then the guard asks about the unlisted one', () => {
  const { decision, reason } = verdictOf({
    command: 'frobnicate eslint.config.mjs AGENTS.md'
  })
  assert.equal(decision, 'ask')
  assert.match(reason, /names `AGENTS\.md`, a rule file/)
})

test('git restoring a listed rule file and PowerShell writing one are not asked', () => {
  assert.equal(
    decisionOf({ command: 'git checkout -- eslint.config.mjs' }),
    NOTHING
  )
  assert.equal(
    decisionOf({
      command: 'Set-Content -Path eslint.config.mjs -Value x',
      shell: 'PowerShell'
    }),
    NOTHING
  )
  assert.equal(
    decisionOf({
      command: 'Set-Content -Path AGENTS.md -Value x',
      shell: 'PowerShell'
    }),
    'ask'
  )
})

// -- what the ask says about approvals -------------------------------------------
const RECORD_OF_CHANGE = /openspec\/changes\/<change>\/approval\.json/

test('Given an approval that lists a file of the guard, when the main session writes it, then the guard asks and says no approval can cover it', () => {
  const { decision, reason } = verdictOf({
    files: listing({ ruleFiles: ['.agents/hooks.json'] }),
    filePath: '.agents/hooks.json'
  })
  assert.equal(decision, 'ask')
  assert.match(reason, /No approval can cover it/)
  assert.match(reason, /`\.agents\/hooks\.json` \(the hook source/)
  assert.doesNotMatch(reason, RECORD_OF_CHANGE)
})

test('an ask with no approval names the record that would cover the file', () => {
  const { reason } = verdictOf({ files: {}, filePath: 'AGENTS.md' })
  assert.match(
    reason,
    /No open approval of the checkout c:\/work\/repo lists `AGENTS\.md`/
  )
  assert.match(reason, RECORD_OF_CHANGE)
  assert.match(reason, /owner's yes/)
  assert.match(reason, /pnpm write-guard:approval <path>/)
  assert.match(reason, /Approve only if the owner asked/)
})

test('an ask beside an open approval names it and says it does not list the file', () => {
  const { reason } = verdictOf({ filePath: 'AGENTS.md' })
  assert.match(
    reason,
    /lists `AGENTS\.md` \(open: openspec\/changes\/2026-12-05-lint\/approval\.json\)/
  )
})

test('an ask beside a malformed approval says why it grants nothing', () => {
  const { reason } = verdictOf({
    files: changeFiles({ record: 'not json' }),
    filePath: 'eslint.config.mjs'
  })
  assert.match(
    reason,
    /openspec\/changes\/2026-12-05-lint\/approval\.json grants nothing: it is not JSON/
  )
})

test('an ask about a folder written whole, or a command naming a rule file, says how approvals bear on it', () => {
  const folder = verdictOf({
    command: 'rm -r eslint-local-rules',
    files: {
      ...listing({ ruleFiles: ['eslint-local-rules/**'] }),
      [`${ROOT}/eslint-local-rules/no-x.mjs`]: 'export default {}'
    }
  })
  assert.match(
    folder.reason,
    /No approval can cover it: the call writes a folder/
  )
  const named = verdictOf({ command: 'frobnicate AGENTS.md' })
  assert.match(named.reason, RECORD_OF_CHANGE)
})
