#!/usr/bin/env node
// ---------------------------------------------------------------------------
// approval-check — the one-file check of an approval record, run as
// `pnpm write-guard:approval <path>` runs it, against a scratch checkout in
// the OS temp directory and the committed policy.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/approval-check.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { withScratchTree } from '../../gate/scratch.mjs'
import { proposalText, recordText } from './approvals.fixtures.mjs'

const CHECK = join(
  dirname(fileURLToPath(import.meta.url)),
  'approval-check.mjs'
)
const CHANGE = '2026-12-05-lint'
const RECORD = `openspec/changes/${CHANGE}/approval.json`
const ARCHIVED = `openspec/changes/archive/${CHANGE}/approval.json`

const run = ({ args, cwd }) => {
  const result = spawnSync(process.execPath, [CHECK, ...args], {
    cwd,
    encoding: 'utf8'
  })
  return {
    output: `${result.stdout}${result.stderr}`,
    status: result.status
  }
}

const withCheckout = ({ record = recordText({ change: CHANGE }), use }) =>
  withScratchTree({
    files: {
      '.git/HEAD': 'ref: refs/heads/main\n',
      [`openspec/changes/${CHANGE}/proposal.md`]: proposalText(),
      [RECORD]: record,
      [`openspec/changes/archive/${CHANGE}/proposal.md`]: proposalText(),
      [ARCHIVED]: recordText({ change: CHANGE })
    },
    prefix: 'write-guard-approval-check-',
    use
  })

test('a record that grants prints what it grants and exits 0', () => {
  withCheckout({
    record: recordText({
      change: CHANGE,
      ruleFiles: ['eslint.config.mjs', 'eslint-local-rules/**']
    }),
    use: ({ root }) => {
      for (const args of [[join(root, RECORD)], [RECORD]]) {
        const { output, status } = run({ args, cwd: root })
        assert.equal(status, 0, output)
        assert.match(output, /write-guard:approval: GRANTS —/)
        assert.match(
          output,
          /eslint\.config\.mjs, eslint-local-rules\/\*\*/
        )
      }
    }
  })
})

test('a record that grants nothing prints why and exits 1', () => {
  withCheckout({
    record: '{ "change": ',
    use: ({ root }) => {
      for (const [args, why] of [
        [[RECORD], /not JSON/],
        [[ARCHIVED], /an open change/],
        [[`openspec/changes/${CHANGE}/missing.json`], /an open change/],
        [
          ['openspec/changes/2026-12-05-gone/approval.json'],
          /no such record/
        ],
        [[], /Usage/]
      ]) {
        const { output, status } = run({ args, cwd: root })
        assert.equal(status, 1, output)
        assert.match(output, why, args.join(' '))
        if (args.length > 0) {
          assert.match(output, /write-guard:approval: GRANTS NOTHING —/)
        }
      }
    }
  })
})

test('a record that reaches a file of the guard grants nothing', () => {
  for (const [entry, reached] of [
    ['.agents/**', /\.agents\/hooks\.json/],
    ['.claude/settings.*', /\.claude\/settings\*\.json/]
  ]) {
    withCheckout({
      record: recordText({ change: CHANGE, ruleFiles: [entry] }),
      use: ({ root }) => {
        const { output, status } = run({ args: [RECORD], cwd: root })
        assert.equal(status, 1, output)
        assert.match(output, /GRANTS NOTHING/)
        assert.match(output, reached)
      }
    })
  }
})
