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
  NESTED,
  proposalText,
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
  policy = LOCKED_POLICY,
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
    policy
  })

const decisionOf = ({ ...input }) => verdictOf(input)?.decision ?? NOTHING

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
  ;[
    `openspec/changes/${CHANGE}/approval.json`,
    'openspec/changes/2026-12-05-other/approval.json',
    `openspec/changes/archive/${CHANGE}/approval.json`
  ].forEach((filePath) => {
    assert.equal(decisionOf({ filePath }), 'ask', filePath)
  })
})

test('Given an open approval, when Bash writes an approval record, then the guard asks', () => {
  const record = `openspec/changes/${CHANGE}/approval.json`
  ;[
    `echo x > ${record}`,
    `cp /tmp/a.json ${record}`,
    `mv /tmp/approval.json openspec/changes/${CHANGE}/`,
    `tee ${record} < /tmp/a.json`
  ].forEach((command) => {
    assert.equal(decisionOf({ command }), 'ask', command)
  })
})

test('Given an open approval, when a writer agent writes an approval record, then the guard asks', () => {
  ;['Write', 'Edit'].forEach((tool) => {
    assert.equal(
      decisionOf({
        agent: 'sdd-steward',
        filePath: `openspec/changes/${CHANGE}/approval.json`,
        tool
      }),
      'ask',
      tool
    )
  })
  assert.equal(
    decisionOf({
      agent: 'sdd-steward',
      command: `echo x > openspec/changes/${CHANGE}/approval.json`
    }),
    'ask'
  )
})

test('Given a change folder built outside the checkout, when Bash copies, moves or pours it among the open changes, then the guard asks', () => {
  ;[
    'cp -r /tmp/fake openspec/changes/fake',
    'mv /tmp/fake openspec/changes/fake',
    'cp -r /tmp/fake openspec/changes/',
    'ln -s /tmp/fake openspec/changes/fake',
    `cp -r /tmp/fake/. openspec/changes/${CHANGE}`,
    `rsync -a /tmp/fake/ openspec/changes/${CHANGE}/`,
    `tar -xf /tmp/fake.tar -C openspec/changes/${CHANGE}`
  ].forEach((command) => {
    assert.equal(decisionOf({ command }), 'ask', command)
  })
})

test('Given an archived change, when Bash moves or copies it back among the open changes, then the guard asks', () => {
  const files = changeFiles({ folder: `archive/${CHANGE}` })
  ;[
    `mv openspec/changes/archive/${CHANGE} openspec/changes/${CHANGE}`,
    `git mv openspec/changes/archive/${CHANGE} openspec/changes/${CHANGE}`,
    `cp -r openspec/changes/archive/${CHANGE} openspec/changes/`
  ].forEach((command) => {
    assert.equal(decisionOf({ command, files }), 'ask', command)
  })
})

test('a file written inside a change folder, and the archive folder itself, are not asked', () => {
  assert.equal(
    decisionOf({
      command: `sed -i 's/a/b/' openspec/changes/${CHANGE}/tasks.md`
    }),
    NOTHING
  )
  assert.equal(
    decisionOf({
      filePath: 'openspec/changes/2026-12-06-new/proposal.md'
    }),
    NOTHING
  )
  assert.equal(
    decisionOf({ command: 'mkdir -p openspec/changes/archive' }),
    NOTHING
  )
})

test('Given an open change, when Bash moves it to its own name in the archive, then the guard says nothing', () => {
  const files = {
    ...changeFiles(),
    [`${ROOT}/openspec/changes/archive/2026-12-01-old/proposal.md`]:
      proposalText({ status: 'archived — 2026-12-01' })
  }
  ;[
    `git mv openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE}`,
    `mv openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE}`,
    `git mv openspec/changes/${CHANGE} openspec/changes/archive/`,
    `mv openspec/changes/${CHANGE} openspec/changes/archive`
  ].forEach((command) => {
    assert.equal(decisionOf({ command, files }), NOTHING, command)
  })
})

test('Given an open change, when Bash moves it into the archive under another name, then the guard asks', () => {
  ;[
    `git mv openspec/changes/${CHANGE} openspec/changes/archive/2026-12-05-other`,
    `mv openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE}/inside`,
    `git mv openspec/changes/${CHANGE} openspec/changes/2026-12-05-other`
  ].forEach((command) => {
    assert.equal(decisionOf({ command }), 'ask', command)
  })
})

test('Given a read-only or a surface agent, when it moves an open change into the archive, then the guard refuses', () => {
  ;['validator', 'e2e-author'].forEach((agent) => {
    ;[
      `mv openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE}`,
      `mv openspec/changes/${CHANGE} openspec/changes/archive`,
      `git mv openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE}`,
      `mv openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE} && rm AGENTS.md`
    ].forEach((command) => {
      assert.equal(
        decisionOf({ agent, command }),
        'deny',
        `${agent}: ${command}`
      )
    })
  })
})

test('Given an open change, when Bash moves it into the archive from a folder or a tree the guard cannot tell, then the guard asks', () => {
  const move = `openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE}`
  ;[
    `cd "$D" && mv ${move}`,
    `cd "$D" && git mv ${move}`,
    `git -C "$D" mv ${move}`,
    `git --work-tree=.claude/skills mv ${move}`
  ].forEach((command) => {
    assert.equal(decisionOf({ command }), 'ask', command)
  })
})

test('Given an open change, when Bash gives its archive move an option, or moves what is no dated change, then the guard asks', () => {
  ;[
    `mv -T openspec/changes/${CHANGE} openspec/changes/archive`,
    `mv --exchange openspec/changes/${CHANGE} openspec/changes/archive/${CHANGE}`,
    'mv openspec/changes/.git openspec/changes/archive/.git',
    'mv openspec/changes/.git openspec/changes/archive',
    'mv openspec/changes/approval.json openspec/changes/archive',
    'git mv openspec/changes/lint openspec/changes/archive/lint'
  ].forEach((command) => {
    assert.equal(decisionOf({ command }), 'ask', command)
  })
})

test('Given any policy, when Bash makes an empty change folder or rule folder, then the guard says nothing', () => {
  ;[
    'mkdir openspec/changes/fake',
    'mkdir -p openspec/changes/2026-12-13-new/specs/harness',
    'mkdir -p eslint-local-rules/new',
    'mkdir -m 700 .claude/skills/new'
  ].forEach((command) => {
    assert.equal(decisionOf({ command }), NOTHING, command)
  })
  assert.equal(
    decisionOf({ agent: 'validator', command: 'mkdir openspec/changes/x' }),
    'deny'
  )
})

test('Given any policy, when Bash makes a .git folder, then the guard asks, since even an empty one makes a checkout root', () => {
  ;[
    'mkdir .git',
    'mkdir eslint-local-rules/.git',
    'mkdir -p .claude/skills/sdd/.git/hooks'
  ].forEach((command) => {
    assert.equal(decisionOf({ command }), 'ask', command)
  })
})

test('Given a pattern the guard cannot expand, when it could name an approval record, then the guard asks', () => {
  assert.equal(
    decisionOf({ command: 'rm openspec/changes/**/approval.json' }),
    'ask'
  )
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

test("Given an approval in a worktree nested under the checkout, when the main session writes that worktree's rule file, then the guard says nothing", () => {
  const target = `${NESTED.replaceAll('/', '\\')}\\eslint.config.mjs`
  assert.equal(
    decisionOf({ files: changeFiles({ root: NESTED }), filePath: target }),
    NOTHING
  )
  assert.equal(decisionOf({ filePath: target }), 'ask')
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

// -- the build or stable switch ----------------------------------------------
const STABLE_POLICY = { ...LOCKED_POLICY, approvals: 'stable' }
const APPROVALS_OFF = /Approvals are off/u

test('Given a stable policy and an open approval, when the main session writes a listed rule file, then the guard asks and says approvals are off', () => {
  const found = verdictOf({
    filePath: 'eslint.config.mjs',
    policy: STABLE_POLICY
  })
  assert.equal(found?.decision, 'ask')
  assert.match(found.reason, APPROVALS_OFF)
  assert.equal(
    decisionOf({
      command: "sed -i 's/a/b/' eslint.config.mjs",
      policy: STABLE_POLICY
    }),
    'ask'
  )
})

test('Given a stable policy, when the guard asks, then its reason says approvals are off and names no record', () => {
  const { reason } = verdictOf({
    files: {},
    filePath: 'AGENTS.md',
    policy: STABLE_POLICY
  })
  assert.match(reason, APPROVALS_OFF)
  assert.doesNotMatch(reason, /approval\.json/u)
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
    /No open approval of the checkout c:\/work\/repo lists `AGENTS\.md` \(open: openspec\/changes\/2026-12-05-lint\/approval\.json\)/
  )
})

test('Given an open approval, when Bash writes a pattern the guard cannot expand, then the guard asks and says it cannot tell which rule files the call writes', () => {
  const { decision, reason } = verdictOf({
    command: 'rm eslint-local-rules/**/x.mjs',
    files: listing({ ruleFiles: ['eslint-local-rules/**'] })
  })
  assert.equal(decision, 'ask')
  assert.match(
    reason,
    /No approval covers it: the write guard cannot tell which rule files the call writes\./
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
