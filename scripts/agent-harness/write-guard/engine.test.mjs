#!/usr/bin/env node
// ---------------------------------------------------------------------------
// engine — the verdict on the calls one tool call stands for: the strongest of
// them, before one deadline they share. A runtime lets a call run once the
// hook is past its timeout, so a deadline for each file of a patch would add
// up past it.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/engine.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { REPO_ROOT } from './claude-hook.fixtures.mjs'
import { testHost } from './decide.fixtures.mjs'
import { judgeCalls } from './engine.mjs'

const CLOCK_STEP_MS = 100
const FILES = 200

const writesOf = ({ paths }) =>
  paths.map((path) => ({
    cwd: testHost.ownRoot,
    tool_input: { file_path: path },
    tool_name: 'Write'
  }))

test('the strongest verdict of the calls holds, and none when no call has one', () => {
  const verdictOf = ({ paths }) =>
    judgeCalls({
      calls: writesOf({ paths }),
      host: testHost,
      ownRoot: REPO_ROOT
    })
  assert.equal(verdictOf({ paths: ['src/a.ts', 'AGENTS.md'] })?.decision, 'ask')
  assert.equal(verdictOf({ paths: ['src/a.ts'] }), undefined)
})

test('the calls share one deadline: past it the rest are asked about, never waved through', () => {
  // Each reading of the clock takes a tenth of a second.
  const clock = { at: 0 }
  const host = {
    ...testHost,
    now: () => {
      clock.at += CLOCK_STEP_MS
      return clock.at
    }
  }
  const verdict = judgeCalls({
    calls: writesOf({
      paths: Array.from({ length: FILES }, (_, k) => `src/${k}.ts`)
    }),
    host,
    ownRoot: REPO_ROOT
  })
  assert.equal(verdict?.decision, 'ask')
  assert.match(verdict.reason, /deadline/u)
})
