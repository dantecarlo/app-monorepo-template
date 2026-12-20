#!/usr/bin/env node
// ---------------------------------------------------------------------------
// cost — the write guard reads a command twice as long for twice the work,
// whatever shape it repeats: a hook past its timeout lets the call through.
// The work is counted (cost.fixtures.mjs), never timed.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/cost.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { BASH_SHAPES, POWERSHELL_SHAPES } from './cost.constant.mjs'
import { assertLinear, workOf } from './cost.fixtures.mjs'
import { AGENT_CONTEXT, POLICY, REPO, testHost } from './decide.fixtures.mjs'
import { decide } from './decide.mjs'

const judgeWith = ({ tool }) => ({ command }) =>
  decide({
    agentContext: AGENT_CONTEXT,
    host: testHost,
    payload: { cwd: REPO, tool_input: { command }, tool_name: tool },
    policy: POLICY
  })

test('the count sees the text matched, an element visited and an element copied', () => {
  const items = [1, 2, 3]
  assert.equal(workOf({ run: () => /a+/u.exec('aaab') }), 4)
  assert.equal(workOf({ run: () => items.map((item) => item) }), 3)
  // Three elements and the end of the list.
  assert.equal(workOf({ run: () => [...items] }), 4)
  // What was replaced is put back.
  assert.equal(workOf({ run: () => undefined }), 0)
})

BASH_SHAPES.forEach((shape) => {
  test(`Bash costs in proportion to its length: ${shape.name}`, () => {
    assertLinear({ judge: judgeWith({ tool: 'Bash' }), shape })
  })
})

POWERSHELL_SHAPES.forEach((shape) => {
  test(`PowerShell costs in proportion to its length: ${shape.name}`, () => {
    assertLinear({ judge: judgeWith({ tool: 'PowerShell' }), shape })
  })
})
