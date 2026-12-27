#!/usr/bin/env node
// ---------------------------------------------------------------------------
// cost — the write guard reads a command twice as long for twice the work,
// whatever shape it repeats: a hook past its timeout lets the call through.
// The work is counted (cost.fixtures.mjs), never timed. A quadratic reader is
// planted for each kind of work the count claims to see, and fails; what the
// count cannot see is refused in the source of both hooks.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/cost.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { BASH_SHAPES, POWERSHELL_SHAPES } from './cost.constant.mjs'
import { assertLinear, growingObjects, workOf } from './cost.fixtures.mjs'
import { AGENT_CONTEXT, POLICY, REPO, testHost } from './decide.fixtures.mjs'
import { decide } from './decide.mjs'

const HOOKS = join(dirname(fileURLToPath(import.meta.url)), '..')
const WORDS = { head: '', name: 'planted', tail: '', unit: 'a ' }

const judgeWith = ({ tool }) => ({ command }) =>
  decide({
    agentContext: AGENT_CONTEXT,
    host: testHost,
    payload: { cwd: REPO, tool_input: { command }, tool_name: tool },
    policy: POLICY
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

// Each reads something of the rest of the command, or of what it has so far,
// once per character.
const at = ({ command, read }) => {
  command.split('').forEach((_, index) => read({ index }))
}
const list = ({ command }) => command.split('')
// Read to the end and find nothing: a search for what is not there, and a
// token that never closes.
const ABSENT = /never/u
const unclosed = /[^"]*"/uy
const UNCLOSED_HERE = /^[^"]*"/u
const countDown = ({ left }) => (left === 0 ? 0 : countDown({ left: left - 1 }))

const quadraticReaders = {
  'a function that calls itself over the rest': ({ command }) =>
    at({ command, read: ({ index }) => countDown({ left: command.length - index }) }),
  'a list concatenated at each step': ({ command }) =>
    list({ command }).reduce((read, item) => read.concat(item), []),
  'a list joined at each step': ({ command }) => {
    const read = []
    at({ command, read: ({ index }) => read[read.push(index) - 1] + read.join('').length })
  },
  'a list searched from its start at each step': ({ command }) => {
    const items = list({ command })
    at({ command, read: () => items.includes('#') })
  },
  'a list sliced at each step': ({ command }) => {
    const items = list({ command })
    at({ command, read: ({ index }) => items.slice(index) })
  },
  'a list spread at each step': ({ command }) =>
    list({ command }).reduce((read, item) => [...read, item], []),
  'a list visited at each step': ({ command }) => {
    const items = list({ command })
    at({ command, read: () => items.map((item) => item) })
  },
  'a Map copied at each step': ({ command }) =>
    list({ command }).reduce((read, _, index) => new Map(read).set(index, 1), new Map()),
  'a string built and searched at each step': ({ command }) => {
    const read = { text: '' }
    at({
      command,
      read: ({ index }) => {
        read.text += command[index]
        return read.text.includes('#')
      }
    })
  },
  'a string searched from its start at each step': ({ command }) =>
    at({ command, read: () => command.indexOf('#') }),
  'a string split at each step': ({ command }) =>
    at({ command, read: ({ index }) => command.slice(index).split(' ') }),
  'an expression held to its place that never closes': ({ command }) =>
    at({
      command,
      read: ({ index }) => {
        unclosed.lastIndex = index
        return unclosed.test(command)
      }
    }),
  'an expression held to the start of the rest that never closes': ({ command }) =>
    at({ command, read: ({ index }) => UNCLOSED_HERE.test(command.slice(index)) }),
  'an expression that finds nothing in the rest': ({ command }) =>
    at({ command, read: ({ index }) => ABSENT.test(command.slice(index)) }),
  'the rest spread into characters': ({ command }) =>
    at({ command, read: ({ index }) => [...command.slice(index)].length })
}

Object.entries(quadraticReaders).forEach(([name, judge]) => {
  test(`a quadratic reader fails: ${name}`, () => {
    assert.throws(
      () => assertLinear({ judge, shape: WORDS }),
      /planted: \d+ counted for \d+ units, \d+ for twice as many/u
    )
  })
})

test('a reader that takes each character once passes', () => {
  assertLinear({
    judge: ({ command }) => {
      at({
        command,
        read: ({ index }) => command.slice(index).startsWith('a') && command.indexOf(' ', index)
      })
      return /^a(?: a)* /u.exec(command)
    },
    shape: WORDS
  })
})

test('a judge that reads nothing fails: the count would be blind', () => {
  assert.throws(
    () => assertLinear({ judge: () => undefined, shape: WORDS }),
    /so the count is blind/u
  )
})

test('what the count replaces is put back, also when the reader throws', () => {
  const { exec } = RegExp.prototype
  const { map } = Array.prototype
  assert.throws(
    () =>
      workOf({
        run: () => {
          throw new Error('read')
        }
      }),
    /read/u
  )
  assert.equal(RegExp.prototype.exec, exec)
  assert.equal(Array.prototype.map, map)
})

// The one shape the count cannot see: an object copied into a larger one.
test('no reader of either hook grows an object by copying it', () => {
  const sources = ['no-force', 'write-guard'].flatMap((folder) =>
    readdirSync(join(HOOKS, folder))
      .filter((name) => name.endsWith('.mjs') && !/\.(?:test|fixtures)\.mjs$/u.test(name))
      .map((name) => join(HOOKS, folder, name))
  )
  assert.ok(sources.length > 0)
  assert.deepEqual(
    sources.flatMap((path) =>
      growingObjects({ source: readFileSync(path, 'utf8') }).map((text) => `${path}: ${text}`)
    ),
    []
  )
  assert.equal(
    growingObjects({ source: 'items.reduce((found, { key }) => ({ ...found, [key]: 1 }), {})' }).length,
    1
  )
  assert.deepEqual(growingObjects({ source: 'return { ...state, skip: [at][0] }' }), [])
})
