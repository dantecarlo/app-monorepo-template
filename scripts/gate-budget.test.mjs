#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion for gate-budget: the gate budget of the harness config, the
// heavy gates counted in a process list, and the verdict.
//
// The cases hand the gate's `run` a budget and a process list, so no case
// reads the machine. The checks run the check as a process over a scratch
// tree in the OS temp directory, which `withScratchTree` removes, and hold
// the template's own budget, its patterns and its gate registry.
//
// Usage:
//   node --test scripts/gate-budget.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { registerCases, runCases } from './gate/cases.mjs'
import { blindGate } from './gate/gate.mjs'
import { REGISTRY_FILE } from './gate/registry.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import {
  BUDGET_KEY,
  countGates,
  describeVerdict,
  gate,
  readListing
} from './gate-budget.mjs'
import { HARNESS_CONFIG } from './verify-harness-config.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const CHECK = join(HERE, 'gate-budget.mjs')
const BYTES_PER_GB = 1_073_741_824
const FAILED = 1
const INDENT = 2
const MAX_GATES = 3
const MIN_FREE_GB = 4
const ROOMY_GB = 8
const BELOW_MINIMUM_GB = 3.9
const FULL_MACHINE_GB = 2
const PLENTY_GB = 20
const READ_GB = 5.25
const TEMPLATE_MAX_GATES = 1
const PUSH = 'git push -u origin feat/example'
const VALIDATE = 'node /opt/corepack/dist/pnpm.js validate'
const LISTING_ERROR = 'powershell did not start'

const BUDGET = Object.freeze({
  commands: ['git(?:\\.exe)?"? .*push', 'pnpm(?:\\.js)?"? validate'],
  freeMemoryGB: MIN_FREE_GB,
  maxGates: MAX_GATES
})

const configTextOf = ({ budget = BUDGET } = {}) =>
  JSON.stringify(
    {
      delivery: { mergePolicy: 'manual' },
      ...(budget === null ? {} : { [BUDGET_KEY]: budget })
    },
    null,
    INDENT
  )

const row = ({ command, pid, ppid = 0, startMs = pid }) => ({
  command,
  pid,
  ppid,
  startMs
})

const validations = ({ count }) =>
  Array.from({ length: count }, (_, index) =>
    row({ command: VALIDATE, pid: index + 1 })
  )

const context = ({
  availableGB = ROOMY_GB,
  configText = configTextOf(),
  error = null,
  processes = []
} = {}) => ({
  availableBytes: availableGB * BYTES_PER_GB,
  configPath: HARNESS_CONFIG,
  configText,
  listing: { error, processes }
})

const findingsOf = (input) => gate.run(context(input))

const countOf = ({ processes }) =>
  countGates({ commands: BUDGET.commands, processes }).length

const runCheck = ({ files }) =>
  withScratchTree({
    files,
    prefix: 'gate-budget-',
    use: ({ root }) =>
      spawnSync(process.execPath, [CHECK, '--root', root], {
        cwd: ROOT,
        encoding: 'utf8'
      })
  })

const templateBudget = () =>
  JSON.parse(readFileSync(join(ROOT, HARNESS_CONFIG), 'utf8'))[BUDGET_KEY]

export const CASES = [
  {
    context: () =>
      context({
        availableGB: MIN_FREE_GB,
        processes: validations({ count: 1 })
      }),
    expected: 0,
    name: 'one more gate may start when the available memory reaches the minimum'
  },
  {
    context: () => context({ availableGB: FULL_MACHINE_GB }),
    expected: 1,
    name: 'with no gate running, the memory minimum still applies'
  },
  {
    context: () =>
      context({
        availableGB: PLENTY_GB,
        processes: validations({ count: MAX_GATES })
      }),
    expected: 1,
    name: 'a gate beyond the maximum is refused whatever the memory'
  },
  {
    context: () => context({ processes: validations({ count: 2 }) }),
    expected: 0,
    name: 'two running gates leave room for a third'
  },
  {
    context: () => context({ configText: configTextOf({ budget: null }) }),
    expected: 1,
    name: 'a harness config with no gate budget is refused'
  },
  {
    context: () => context({ configText: '{ "gateBudget": ' }),
    expected: 1,
    name: 'a harness config that does not parse is refused'
  }
]

const checks = [
  {
    name: 'a gate below the memory minimum is refused',
    run: () => {
      const found = findingsOf({
        availableGB: BELOW_MINIMUM_GB,
        processes: validations({ count: 1 })
      })
      assert.equal(found.length, 1, found.join('\n'))
      assert.match(found[0], /3\.9 GB.*available.*4 GB/u)
    }
  },
  {
    name: 'a process list that cannot be read is refused',
    run: () => {
      const found = findingsOf({ error: LISTING_ERROR })
      assert.equal(found.length, 1, found.join('\n'))
      assert.ok(found[0].includes(LISTING_ERROR), found[0])
    }
  },
  {
    name: 'a listing that fails is read as its error, never as no gates',
    run: async () => {
      const listing = await readListing({
        list: async () => {
          throw new Error('powershell exited 1')
        }
      })
      assert.equal(listing.error, 'powershell exited 1')
      assert.deepEqual(listing.processes, [])
    }
  },
  {
    name: 'a push and the validation it runs count as one gate',
    run: () => {
      const processes = [
        row({ command: PUSH, pid: 1 }),
        row({ command: 'sh .husky/pre-push', pid: 2, ppid: 1 }),
        row({ command: VALIDATE, pid: 3, ppid: 2 })
      ]
      assert.equal(countOf({ processes }), 1)
    }
  },
  {
    name: 'a validation with no parent link to a push counts as a gate of its own',
    run: () =>
      assert.equal(
        countOf({
          processes: [
            row({ command: PUSH, pid: 1 }),
            row({ command: VALIDATE, pid: 2 })
          ]
        }),
        2
      )
  },
  {
    name: 'a parent pid held by a younger process links no gates',
    run: () =>
      assert.equal(
        countOf({
          processes: [
            row({ command: PUSH, pid: 1, startMs: 9 }),
            row({ command: VALIDATE, pid: 3, ppid: 1, startMs: 5 })
          ]
        }),
        2
      )
  },
  {
    name: 'a gate of another checkout on the machine counts',
    run: () =>
      assert.equal(
        countOf({
          processes: [
            row({
              command: 'node /other/repository/pnpm.js validate',
              pid: 1
            })
          ]
        }),
        1
      )
  },
  {
    name: 'a process that matches no pattern is not counted',
    run: () =>
      assert.equal(
        countOf({
          processes: [
            row({ command: 'node server.js', pid: 1 }),
            row({ command: 'git status', pid: 2 })
          ]
        }),
        0
      )
  },
  {
    name: 'the check over a harness config with no gate budget exits 1 and names it',
    run: () => {
      const result = runCheck({
        files: { [HARNESS_CONFIG]: configTextOf({ budget: null }) }
      })
      assert.equal(result.status, FAILED, result.stdout)
      assert.ok(result.stderr.includes(HARNESS_CONFIG), result.stderr)
      assert.ok(result.stderr.includes(BUDGET_KEY), result.stderr)
    }
  },
  {
    name: 'a harness config that is not there is refused, naming it',
    run: () => {
      const result = runCheck({ files: {} })
      assert.equal(result.status, FAILED, result.stdout)
      assert.ok(result.stderr.includes(HARNESS_CONFIG), result.stderr)
      assert.ok(result.stderr.includes('is not there'), result.stderr)
    }
  },
  {
    name: 'a budget field out of range is refused by its name',
    run: () =>
      [
        { maxGates: 0 },
        { maxGates: 1.5 },
        { maxGates: '3' },
        { freeMemoryGB: 0 },
        { freeMemoryGB: -1 },
        { freeMemoryGB: '4' },
        { commands: [] },
        { commands: 'git push' },
        { commands: ['('] }
      ].forEach((wrong) => {
        const found = findingsOf({
          configText: configTextOf({ budget: { ...BUDGET, ...wrong } })
        })
        assert.equal(found.length, 1, JSON.stringify(wrong))
        assert.match(
          found[0],
          new RegExp(Object.keys(wrong)[0], 'u'),
          JSON.stringify(wrong)
        )
      })
  },
  {
    name: 'a budget with a field missing is refused by its name',
    run: () =>
      Object.keys(BUDGET).forEach((field) => {
        const budget = { ...BUDGET }
        delete budget[field]
        const found = findingsOf({ configText: configTextOf({ budget }) })
        assert.equal(found.length, 1, field)
        assert.match(found[0], new RegExp(field, 'u'), field)
      })
  },
  {
    name: 'a command pattern that matches an empty line is refused',
    run: () => {
      const found = findingsOf({
        configText: configTextOf({
          budget: { ...BUDGET, commands: ['git push', 'x*'] }
        })
      })
      assert.equal(found.length, 1, found.join('\n'))
      assert.match(found[0], /commands/u)
      assert.ok(found[0].includes('x*'), found[0])
    }
  },
  {
    name: 'a verdict states what it counted and what it does not cover',
    run: () => {
      const said = describeVerdict(
        context({
          availableGB: READ_GB,
          processes: validations({ count: 1 })
        })
      )
      assert.ok(said.includes(`pid 1 ${VALIDATE}`), said)
      assert.match(said, /5\.2 GB/u)
      assert.match(said, /3 gate\(s\) and 4 GB/u)
      assert.ok(said.includes(HARNESS_CONFIG), said)
      assert.match(said, /turn granted whose gate has not started/u)
    }
  },
  {
    name: "the template's budget allows one gate at a time and needs 4 GB free",
    run: () => {
      const budget = templateBudget()
      assert.equal(budget.maxGates, TEMPLATE_MAX_GATES)
      assert.equal(budget.freeMemoryGB, MIN_FREE_GB)
      assert.deepEqual(
        gate.run(
          context({
            availableGB: ROOMY_GB,
            configText: readFileSync(join(ROOT, HARNESS_CONFIG), 'utf8')
          })
        ),
        []
      )
    }
  },
  {
    name: "the template's budget matches a push, a validation run and an install",
    run: () => {
      const { commands } = templateBudget()
      const heavy = [
        'git push -u origin feat/example',
        '"C:\\Program Files\\Git\\mingw64\\bin\\git.exe" push -u origin x',
        '"C:\\Program Files\\Git\\mingw64\\bin\\git.exe" -C C:/w push origin x',
        'git -c core.hooksPath=.husky/_ push',
        'pnpm validate',
        'C:\\n\\node.exe C:/n/node_modules/corepack/dist/pnpm.js validate',
        'node /usr/lib/pnpm.mjs -s run validate',
        '"C:\\Program Files\\nodejs\\node.exe" scripts/validate.mjs',
        'node scripts/validate.mjs --profile strict',
        'pnpm install',
        '"C:\\n\\node.exe"   "C:\\n\\corepack\\dist\\pnpm.js" install',
        'node /usr/lib/pnpm.cjs i',
        'C:\\Users\\u\\pnpm.exe install --frozen-lockfile'
      ]
      const light = [
        'pnpm lint',
        'node /usr/lib/pnpm.cjs lint',
        'git commit -m "push the button"',
        'git remote-https origin https://github.com/o/r.git',
        'node pnpm.js verify:specs',
        'node pnpm.js validate:other',
        'node --test scripts/validate.test.mjs',
        'codex exec "run git push, then pnpm validate"'
      ]
      heavy.forEach((command, pid) =>
        assert.equal(
          countGates({ commands, processes: [row({ command, pid })] })
            .length,
          1,
          command
        )
      )
      light.forEach((command, pid) =>
        assert.equal(
          countGates({ commands, processes: [row({ command, pid })] })
            .length,
          0,
          command
        )
      )
    }
  },
  {
    name: "the template's validate runs the tests of the budget and not the check",
    run: () => {
      const { scripts } = JSON.parse(
        readFileSync(join(ROOT, 'package.json'), 'utf8')
      )
      const { steps } = JSON.parse(
        readFileSync(join(ROOT, REGISTRY_FILE), 'utf8')
      )
      const ids = steps.map(({ id }) => id)
      assert.ok(ids.includes('gate:budget:test'))
      assert.ok(!ids.includes('gate:budget'))
      assert.equal(scripts['gate:budget'], 'node scripts/gate-budget.mjs')
      assert.equal(
        scripts['gate:budget:test'],
        'node --test scripts/gate-budget.test.mjs'
      )
    }
  },
  {
    name: 'the cases fail against a gate that finds nothing',
    run: () =>
      assert.ok(
        runCases({ cases: CASES, gate: blindGate({ gate }) }).length > 0,
        'every case passed a blinded gate'
      )
  }
]

registerCases({ cases: CASES, checks, gate, meta: import.meta })
