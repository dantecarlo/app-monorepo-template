// ---------------------------------------------------------------------------
// Every module of the write guard and of the no-force hook loads on its own.
//
// A constant file that reads a value through a logic module, rather than
// from the constant file that defines it, closes an import cycle, and a
// module that enters the cycle first reads that value before it is bound:
// `Cannot access 'LEVEL' before initialization`. Which module enters first
// depends on who imports it, so each one is loaded in a process of its own.
// A hook that cannot load lets every call through.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HOOKS = join(dirname(fileURLToPath(import.meta.url)), '..')
const FOLDERS = ['write-guard', 'no-force']
// A command-line entry that runs, and exits, when it loads.
const COMMAND_LINE_ENTRIES = ['approval-check.mjs']
const TEST_FILE = /\.test\.mjs$/u

const modulesOf = ({ folder }) =>
  readdirSync(join(HOOKS, folder))
    .filter((name) => name.endsWith('.mjs') && !TEST_FILE.test(name))
    .filter((name) => !COMMAND_LINE_ENTRIES.includes(name))
    .map((name) => join(HOOKS, folder, name))

test('every module of the write guard and the no-force hook loads on its own', () => {
  const modules = FOLDERS.map((folder) => modulesOf({ folder }))
  modules.forEach((paths, at) => assert.ok(paths.length > 0, FOLDERS[at]))
  const failures = modules.flat().flatMap(
    (path) => {
      const url = pathToFileURL(path).href
      const run = spawnSync(
        process.execPath,
        ['--input-type=module', '-e', `await import(${JSON.stringify(url)})`],
        { encoding: 'utf8', input: '' }
      )
      return run.status === 0 ? [] : [`${path}: ${run.stderr.trim().split('\n').at(-1)}`]
    }
  )
  assert.deepEqual(failures, [])
})
