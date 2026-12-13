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
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { withScratchTree } from '../../gate/scratch.mjs'
import { proposalText, recordText } from './approvals.fixtures.mjs'
import {
  GUARD_DIRECTORY,
  LOADED_MODULES,
  REPO_ROOT
} from './claude-hook.fixtures.mjs'
import { AGENT_CONTEXT_FILE, POLICY_FILE } from './policy.mjs'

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

// A copy of the guard, run from a scratch checkout whose policy says
// `stable`, on a record of that same checkout.
const stableGuardFiles = () => ({
  ...Object.fromEntries(
    readdirSync(join(REPO_ROOT, GUARD_DIRECTORY))
      .filter(
        (entry) => entry.endsWith('.mjs') && !entry.includes('.test.')
      )
      .map((entry) => [
        `${GUARD_DIRECTORY}/${entry}`,
        readFileSync(join(REPO_ROOT, GUARD_DIRECTORY, entry), 'utf8')
      ])
  ),
  ...Object.fromEntries(
    LOADED_MODULES.map((path) => [
      path,
      readFileSync(join(REPO_ROOT, path), 'utf8')
    ])
  ),
  [AGENT_CONTEXT_FILE]: readFileSync(
    join(REPO_ROOT, AGENT_CONTEXT_FILE),
    'utf8'
  ),
  [POLICY_FILE]: JSON.stringify({
    ...JSON.parse(readFileSync(join(REPO_ROOT, POLICY_FILE), 'utf8')),
    approvals: 'stable'
  })
})

test('a record under a stable policy grants nothing and says approvals are off', () => {
  withScratchTree({
    files: {
      ...stableGuardFiles(),
      '.git/HEAD': 'ref: refs/heads/main\n',
      [`openspec/changes/${CHANGE}/proposal.md`]: proposalText(),
      [RECORD]: recordText({ change: CHANGE })
    },
    prefix: 'write-guard-approval-stable-',
    use: ({ root }) => {
      const result = spawnSync(
        process.execPath,
        [join(root, GUARD_DIRECTORY, 'approval-check.mjs'), RECORD],
        { cwd: root, encoding: 'utf8' }
      )
      const output = `${result.stdout}${result.stderr}`
      assert.equal(result.status, 1, output)
      assert.match(output, /GRANTS NOTHING/u)
      assert.match(output, /approvals are off/iu)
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
