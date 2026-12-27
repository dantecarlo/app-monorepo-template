#!/usr/bin/env node
// ---------------------------------------------------------------------------
// patch-paths — the files a patch of the `*** Begin Patch` format writes:
// Codex's apply_patch and OpenCode's patch tool. Every header names one,
// read over: a header with leading space counts, a content line does not.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/patch-paths.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { patchPaths } from './patch-paths.mjs'
import { CODEX, OPENCODE } from './runtime.fixtures.mjs'

const SPACES = 200_000
const READ_BOUND_MS = 2_000

test('the recorded Codex patches name the file each one writes', () => {
  assert.deepEqual(
    patchPaths({ text: CODEX.patchRule.tool_input.command }),
    ['AGENTS.md']
  )
  assert.deepEqual(
    patchPaths({ text: CODEX.patchNotes.tool_input.command }),
    ['docs/notes.md']
  )
})

test('the recorded OpenCode patch, with no newline at its end, names its file', () => {
  assert.deepEqual(
    patchPaths({ text: OPENCODE.patchRule.event.input.patchText }),
    ['AGENTS.md']
  )
})

test('every header names a file: add, delete, update and the target of a move', () => {
  const text = [
    '*** Begin Patch',
    '*** Add File: a.md',
    '+a',
    '*** Delete File: b.md',
    '*** Update File: c.md',
    '*** Move to: d/c.md',
    '@@',
    '-x',
    '+y',
    '*** End Patch'
  ].join('\r\n')
  assert.deepEqual(patchPaths({ text }), ['a.md', 'b.md', 'c.md', 'd/c.md'])
})

test('a header with space around it still counts, and a content line never does', () => {
  const text = [
    '*** Begin Patch',
    '  *** Update File:   AGENTS.md  ',
    '@@',
    '+*** Update File: added-line.md',
    '-*** Delete File: removed-line.md',
    '*** End Patch'
  ].join('\n')
  assert.deepEqual(patchPaths({ text }), ['AGENTS.md'])
})

test('a header after a character Rust trims and JavaScript keeps still counts', () => {
  const nextLine = String.fromCodePoint(0x85)
  const text = [
    '*** Begin Patch',
    '*** Update File: docs/a.md',
    `${nextLine}*** Update File: AGENTS.md${nextLine}`,
    '*** End Patch'
  ].join('\n')
  assert.deepEqual(patchPaths({ text }), ['docs/a.md', 'AGENTS.md'])
})

test('a path holds whatever its line holds, a line separator or a lone CR included', () => {
  const separators = [0x2028, 0x2029, 0x0d].map((code) =>
    String.fromCodePoint(code)
  )
  separators.forEach((separator) => {
    const path = `.claude/skills/a${separator}b/SKILL.md`
    assert.deepEqual(patchPaths({ text: `*** Add File: ${path}\n+x` }), [path])
  })
})

// The cost suite counts what a reader reads and cannot see a pattern read a run
// again from each of its characters. This run took one 20 seconds.
test('a long run of spaces inside a line is read long before the hook times out', () => {
  const line = `x${' '.repeat(SPACES)}y`
  const start = performance.now()
  assert.deepEqual(patchPaths({ text: `${line}\n*** Add File: a.md` }), ['a.md'])
  assert.ok(performance.now() - start < READ_BOUND_MS)
})

test('a header that names no file gives an empty path, which the guard refuses to read', () => {
  assert.deepEqual(
    patchPaths({ text: '*** Begin Patch\n*** Add File:\n*** End Patch' }),
    ['']
  )
})

test('a text with no header names no file', () => {
  assert.deepEqual(patchPaths({ text: 'echo hello' }), [])
  assert.deepEqual(patchPaths({ text: '' }), [])
})
