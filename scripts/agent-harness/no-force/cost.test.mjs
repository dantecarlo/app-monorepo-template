#!/usr/bin/env node
// ---------------------------------------------------------------------------
// cost — the no-force hook reads a command twice as long for twice the work,
// whatever shape it repeats, and refuses a PowerShell command that costs more
// than its budget: a hook past its timeout lets the call through. The work is
// counted (the write guard's cost.fixtures.mjs), never timed.
//
// Usage:
//   node --test scripts/agent-harness/no-force/cost.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  BASH_SHAPES,
  COST_UNITS,
  POWERSHELL_SHAPES
} from '../write-guard/cost.constant.mjs'
import { assertLinear, commandOf } from '../write-guard/cost.fixtures.mjs'
import { decide } from './decide.mjs'
import { READ_BUDGET, readStatements } from './powershell.mjs'

const judgeWith = ({ tool }) => ({ command }) =>
  decide({ payload: { tool_input: { command }, tool_name: tool } })

const SHAPES = [
  ...BASH_SHAPES.map((shape) => ({ shape, tool: 'Bash' })),
  ...POWERSHELL_SHAPES.map((shape) => ({ shape, tool: 'PowerShell' }))
]

SHAPES.forEach(({ shape, tool }) => {
  test(`${tool} costs in proportion to its length, and the force is refused: ${shape.name}`, () => {
    const judge = judgeWith({ tool })
    assertLinear({ judge, shape })
    const verdict = judge({ command: commandOf({ shape, units: COST_UNITS }) })
    assert.equal(verdict?.decision, 'deny')
  })
})

test('no input can loop the PowerShell reader past its budget', () => {
  // Each `"$(` is matched to its `)` and read again inside it, so the cost
  // grows with the length times the nesting.
  const nested = `${'"$('.repeat(20_000)}a${')"'.repeat(20_000)}`
  const work = { read: 0 }
  const read = readStatements({ command: `${nested}; git push --force`, work })
  assert.match(read.unreadable, /too long/u)
  // A reader past the budget stops where it stands.
  assert.ok(work.read <= READ_BUDGET + nested.length, String(work.read))
  const verdict = judgeWith({ tool: 'PowerShell' })({ command: nested })
  assert.equal(verdict.decision, 'deny')
  assert.match(verdict.reason, /cannot read this call/u)
})

test('a long PowerShell command stays inside the budget', () => {
  const work = { read: 0 }
  const read = readStatements({
    command: 'Write-Output "a $(Get-Date) b"\n'.repeat(5000),
    work
  })
  assert.equal(read.unreadable, undefined)
  assert.ok(work.read * 2 < READ_BUDGET, String(work.read))
})
