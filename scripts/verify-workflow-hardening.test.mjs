#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion for verify-workflow-hardening. Once the repository's workflows
// are hardened the gate has no finding there, so its cases are the only
// evidence it can go red at all.
//
// The cases hand the gate's `run` synthetic workflows, each differing from a
// hardened one by the lines that plant one defect: an action not pinned to a
// commit, a workflow or a job with no least-privilege permissions, a
// pull_request_target workflow that checks out the pull request's head, an
// event value interpolated into a run: script, and a line the gate cannot
// read. The checks then run the gate as a process over a scratch tree, which
// `withScratchTree` removes, and over the repository itself.
//
// Usage:
//   node --test scripts/verify-workflow-hardening.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { registerCases, runCases } from './gate/cases.mjs'
import { blindGate } from './gate/gate.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import { gate } from './verify-workflow-hardening.mjs'

const GATE = join(
  dirname(fileURLToPath(import.meta.url)),
  'verify-workflow-hardening.mjs'
)
const FAILED = 1
const PASSED = 0
const CI = '.github/workflows/ci.yml'
const RELEASE = '.github/workflows/release.yaml'
const SHA = '11d5960a326750d5838078e36cf38b85af677262'
const CHECKOUT = `      - uses: actions/checkout@${SHA} # v4.4.0`

const ON_PULL_REQUEST = [
  'on:',
  '  pull_request:',
  '    branches:',
  "      - '**'"
]
const ON_TARGET = ['on:', '  pull_request_target:', '    types: [opened]']
const TOP = ['permissions: {}']
const JOB_PERMISSIONS = ['    permissions:', '      contents: read']
const CHECKOUT_STEP = [
  CHECKOUT,
  '        with:',
  '          fetch-depth: 0'
]

// A hardened workflow: a pinned checkout, no scope granted at the top, each
// job granting its own, and the event's title read through env: in a run:
// script, never interpolated into it.
const workflowWith = ({
  checkout = CHECKOUT_STEP,
  on = ON_PULL_REQUEST,
  shared = JOB_PERMISSIONS,
  steps = [],
  top = TOP,
  validate = JOB_PERMISSIONS
} = {}) =>
  [
    'name: CI',
    ...on,
    ...top,
    'jobs:',
    '  validate:',
    '    runs-on: ubuntu-latest',
    ...validate,
    '    steps:',
    ...checkout,
    '      - name: Echo the title',
    "        if: github.event_name == 'pull_request'",
    '        env:',
    '          TITLE: ${{ github.event.pull_request.title }}',
    '        run: |',
    '          echo "$TITLE"',
    ...steps,
    '  shared:',
    ...shared,
    `    uses: octo-org/ci/.github/workflows/lint.yml@${SHA} # v2.0.0`,
    ''
  ].join('\n')

const workflows = ({ files }) => ({
  workflows: Object.entries(files).map(([path, text]) => ({
    path,
    text
  }))
})

const one =
  ({ options } = {}) =>
  () =>
    workflows({ files: { [CI]: workflowWith(options) } })

const checkoutWith = ({ entry }) => [
  CHECKOUT,
  '        with:',
  `          ${entry}`
]

// A workflow triggered by `on` whose checkout takes one `with:` entry.
const headCheckout = ({ entry, on = ON_TARGET }) =>
  one({ options: { checkout: checkoutWith({ entry }), on } })

const HEAD_REF_ENTRY = 'ref: ${{ github.head_ref }}'

export const cases = [
  {
    context: one(),
    expected: 0,
    name: 'a hardened workflow passes'
  },
  {
    context: one({
      options: {
        checkout: [
          '      - uses: actions/checkout@v4',
          ...CHECKOUT_STEP.slice(1)
        ]
      }
    }),
    expected: 1,
    name: 'an action pinned to a tag is refused'
  },
  {
    context: one({ options: { top: [] } }),
    expected: 1,
    name: 'a workflow with no top-level permissions is refused'
  },
  ...['write-all', 'read-all'].flatMap((grant) => [
    {
      context: one({ options: { top: [`permissions: ${grant}`] } }),
      expected: 1,
      name: `a workflow that grants ${grant} is refused`
    },
    {
      context: one({
        options: { validate: [`    permissions: ${grant}`] }
      }),
      expected: 1,
      name: `a job that grants ${grant} is refused`
    }
  ]),
  {
    context: one({
      options: { top: ['permissions:', '  contents: write'] }
    }),
    expected: 1,
    name: 'a workflow that grants a write scope to every job is refused'
  },
  {
    context: one({
      options: { top: ['permissions: { contents: read }'] }
    }),
    expected: 0,
    name: 'a workflow that grants read scopes in flow style passes'
  },
  {
    context: one({ options: { top: ['permissions:'] } }),
    expected: 1,
    name: 'a permissions key that holds nothing is refused'
  },
  {
    context: one({ options: { validate: [] } }),
    expected: 1,
    name: 'a job with no permissions of its own is refused'
  },
  {
    context: one({ options: { shared: [] } }),
    expected: 1,
    name: 'a job that calls a reusable workflow with no permissions is refused'
  },
  {
    context: one({
      options: {
        validate: ['    permissions: ${{ fromJSON(vars.PERMISSIONS) }}']
      }
    }),
    expected: 1,
    name: 'a job whose permissions are an expression is refused'
  },
  {
    context: one({
      options: {
        validate: ['    permissions:', '      contents: admin']
      }
    }),
    expected: 1,
    name: 'a scope that is not read, write or none is refused'
  },
  {
    context: one({
      options: {
        validate: [
          '    permissions:',
          '      contents: read # checkout',
          '      pull-requests: write'
        ]
      }
    }),
    expected: 0,
    name: 'a job that grants itself a write scope passes'
  },
  {
    context: one({ options: { shared: ['    permissions: {}'] } }),
    expected: 0,
    name: 'a job that grants no scope passes'
  },
  {
    context: headCheckout({
      entry: 'ref: ${{ github.event.pull_request.head.sha }}'
    }),
    expected: 1,
    name: 'a pull_request_target workflow that checks out the head sha is refused'
  },
  {
    context: headCheckout({ entry: HEAD_REF_ENTRY }),
    expected: 1,
    name: 'a pull_request_target workflow that checks out the head ref is refused'
  },
  {
    context: headCheckout({
      entry:
        'repository: ${{ github.event.pull_request.head.repo.full_name }}'
    }),
    expected: 1,
    name: "a pull_request_target workflow that checks out the head's fork is refused"
  },
  {
    context: headCheckout({
      entry: 'ref: refs/pull/${{ github.event.number }}/merge'
    }),
    expected: 1,
    name: 'a pull_request_target workflow that checks out the merge ref is refused'
  },
  {
    context: one({
      options: {
        on: ON_TARGET,
        checkout: [
          CHECKOUT,
          '        with: { ref: "${{ github.event.pull_request.head.sha }}" }'
        ]
      }
    }),
    expected: 1,
    name: 'a head checkout written in flow style is refused'
  },
  {
    context: headCheckout({
      entry: HEAD_REF_ENTRY,
      on: ['on: [push, pull_request_target]']
    }),
    expected: 1,
    name: 'pull_request_target in a flow list of triggers is read'
  },
  {
    context: headCheckout({
      entry: HEAD_REF_ENTRY,
      on: ['on: pull_request_target']
    }),
    expected: 1,
    name: 'pull_request_target as the one trigger is read'
  },
  {
    context: headCheckout({
      entry: HEAD_REF_ENTRY,
      on: ['on:', '  - push', '  - pull_request_target']
    }),
    expected: 1,
    name: 'pull_request_target in a block list of triggers is read'
  },
  {
    context: headCheckout({
      entry: HEAD_REF_ENTRY,
      on: ['"on":', '  pull_request_target:']
    }),
    expected: 1,
    name: 'a quoted on: key is read'
  },
  {
    context: one({
      options: {
        on: ON_TARGET,
        steps: ['      - run: gh pr checkout "$PR_NUMBER"']
      }
    }),
    expected: 1,
    name: 'a pull_request_target workflow that runs gh pr checkout is refused'
  },
  {
    context: one({ options: { on: ON_TARGET } }),
    expected: 0,
    name: 'a pull_request_target workflow that checks out its base passes'
  },
  {
    context: headCheckout({
      entry: 'ref: ${{ github.event.pull_request.head.sha }}',
      on: ON_PULL_REQUEST
    }),
    expected: 0,
    name: 'a pull_request workflow may check out the head'
  },
  {
    context: one({
      options: {
        steps: ['      - run: echo "${{ github.event.issue.title }}"']
      }
    }),
    expected: 1,
    name: 'an event value interpolated into an inline run: is refused'
  },
  {
    context: one({
      options: {
        steps: [
          '      - name: Greet',
          '        run: |',
          '          echo "hello"',
          '          echo "${{github.event.comment.body}}"'
        ]
      }
    }),
    expected: 1,
    name: 'an event value interpolated into a run: block is refused'
  },
  {
    context: one({
      options: {
        steps: ['      - run: git switch "${{ github.head_ref }}"']
      }
    }),
    expected: 1,
    name: 'the head ref interpolated into a run: is refused'
  },
  {
    context: one({
      options: {
        steps: [
          '      - run: >-',
          "          echo '${{ github.event.pull_request.body }}'",
          "          && echo '${{ github.event.review.body }}'"
        ]
      }
    }),
    expected: 2,
    name: 'every interpolated event value is a finding of its own'
  },
  {
    context: one({
      options: {
        steps: [
          '      - run: echo "${{ github.event_name }} ${{ github.sha }}"'
        ]
      }
    }),
    expected: 0,
    name: 'a value the event sender does not write may be interpolated'
  },
  {
    context: one({
      options: {
        validate: [
          ...JOB_PERMISSIONS,
          '    defaults:',
          '      run:',
          '        shell: bash'
        ]
      }
    }),
    expected: 0,
    name: 'the run: of a job default is no script'
  },
  {
    context: one({
      options: {
        steps: [
          '      - run: |',
          '          echo "permissions: write-all"',
          '          echo "on: pull_request_target"'
        ]
      }
    }),
    expected: 0,
    name: 'a key inside a run script is text, not a key'
  },
  {
    context: () =>
      workflows({
        files: {
          [CI]: [
            'on: push',
            ...TOP,
            'jobs:',
            '  validate:',
            ...JOB_PERMISSIONS,
            '    steps:',
            CHECKOUT.replace('      - ', '    - '),
            '    - run: echo "${{ github.event.head_commit.message }}"'
          ].join('\n')
        }
      }),
    expected: 1,
    name: 'a step list at its key column is read'
  },
  {
    context: one({
      options: { top: ['permissions: {', '  contents: read', '}'] }
    }),
    expected: 0,
    name: 'a flow mapping written over lines is read'
  },
  {
    context: one({ options: { top: [...TOP, '? complex key'] } }),
    expected: 1,
    name: 'a line the gate cannot read is refused'
  },
  {
    context: () =>
      workflows({
        files: {
          [CI]: workflowWith(),
          [RELEASE]: workflowWith({ top: [] })
        }
      }),
    expected: 1,
    name: 'a workflow with the .yaml extension is judged too'
  }
]

const details = ({ ...options }) =>
  gate.run(one({ options })()).map(({ detail }) => detail)

const runGate = ({ files }) =>
  withScratchTree({
    files,
    prefix: 'workflow-hardening-run-',
    use: ({ root }) =>
      spawnSync(process.execPath, [GATE, '--root', root], {
        encoding: 'utf8'
      })
  })

const checks = [
  {
    name: 'a missing permissions finding names the file, or the job and its line',
    run: () => {
      assert.match(
        details({ top: [] })[0],
        /^\.github\/workflows\/ci\.yml: the workflow declares no top-level permissions:/u
      )
      assert.match(
        details({ validate: [] })[0],
        /^\.github\/workflows\/ci\.yml:8: job validate declares no permissions: of its own/u
      )
    }
  },
  {
    name: 'a head checkout finding names the line and the ref it checks out',
    run: () => {
      const [detail] = details({
        on: ON_TARGET,
        checkout: checkoutWith({ entry: 'ref: ${{ github.head_ref }}' })
      })
      assert.equal(
        detail,
        `${CI}:14: a pull_request_target workflow checks out the pull ` +
          "request's head (ref: ${{ github.head_ref }}), so the author's " +
          "code runs with the base repository's token and secrets"
      )
    }
  },
  {
    name: 'an injection finding names the line and the expression',
    run: () => {
      const [detail] = details({
        steps: [
          '      - run: |',
          '          echo one',
          '          echo "${{ github.event.issue.title }}"'
        ]
      })
      assert.equal(
        detail,
        `${CI}:24: run: interpolates \${{ github.event.issue.title }}, ` +
          'which the sender of the event writes, into a shell script; ' +
          'pass it through env: and read the variable'
      )
    }
  },
  {
    name: 'the cases fail against a gate that finds nothing',
    run: () => {
      const failures = runCases({
        cases,
        gate: blindGate({ gate })
      })
      assert.ok(failures.length > 0, 'every case passed a blinded gate')
    }
  },
  {
    name: 'the gate run over a workflow with no permissions exits 1 and names it',
    run: () => {
      const result = runGate({
        files: { [CI]: workflowWith({ top: [] }) }
      })
      assert.equal(result.status, FAILED, result.stdout)
      assert.match(result.stderr, /verify-workflow-hardening: 1 problem/u)
      assert.match(
        result.stderr,
        /ci\.yml: the workflow declares no top-level/u
      )
    }
  },
  {
    name: 'the gate exits 0 over the repository and states what it judged',
    run: () => {
      const result = spawnSync(process.execPath, [GATE], {
        encoding: 'utf8'
      })
      assert.equal(result.status, PASSED, result.stderr)
      assert.match(result.stdout, /verify-workflow-hardening: PASS/u)
      assert.match(
        result.stdout,
        /\d+ workflow file\(s\), \d+ job\(s\), \d+ uses: line\(s\) and \d+ run: script\(s\)/u
      )
      assert.match(result.stdout, /NOT covered: /u)
    }
  }
]

registerCases({ cases, checks, gate, meta: import.meta })
