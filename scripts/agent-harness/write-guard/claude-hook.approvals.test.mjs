#!/usr/bin/env node
// ---------------------------------------------------------------------------
// claude-hook.approvals — end to end: the real hook, with the committed
// policy at `build` or at `stable`, reads the approval record of an open
// change from the disk of the checkout a file sits in. The checkout is a
// scratch tree in the OS temp directory holding a `.git` and the copy of the
// guard it runs, which `withScratchTree` removes; a checkout under the temp
// dir is still a checkout to the guard.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/claude-hook.approvals.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'

import { withScratchTree } from '../../gate/scratch.mjs'
import { proposalText, recordText } from './approvals.fixtures.mjs'
import {
  GUARD_DIRECTORY,
  guardCopyFiles,
  payloadFor,
  spawnHook
} from './claude-hook.fixtures.mjs'
import { APPROVALS_MODE } from './policy.mjs'

const CHANGE = '2026-12-05-lint'
const FOLDER = `openspec/changes/${CHANGE}`

const withCheckout = ({ approvals = APPROVALS_MODE.build, files, use }) =>
  withScratchTree({
    files: {
      ...guardCopyFiles({ approvals }),
      '.git/HEAD': 'ref: refs/heads/main\n',
      'AGENTS.md': '# AGENTS\n',
      'eslint.config.mjs': 'export default []\n',
      ...files
    },
    prefix: 'write-guard-approvals-',
    use
  })

const ask = ({ agent, filePath, root }) =>
  spawnHook({
    hook: join(root, GUARD_DIRECTORY, 'claude-hook.mjs'),
    input: payloadFor({ agent, cwd: root, filePath: join(root, filePath) })
  })

test('END TO END: a rule file an open approval lists is written unasked, and any other still asks', () => {
  withCheckout({
    files: {
      [`${FOLDER}/approval.json`]: recordText({ change: CHANGE }),
      [`${FOLDER}/proposal.md`]: proposalText()
    },
    use: ({ root }) => {
      assert.equal(ask({ filePath: 'eslint.config.mjs', root }), null)
      const other = ask({ filePath: 'AGENTS.md', root })
      assert.equal(other?.permissionDecision, 'ask')
      assert.match(
        other.permissionDecisionReason,
        new RegExp(`\\(open: ${FOLDER}/approval\\.json\\)`, 'u')
      )
      assert.equal(
        ask({ agent: 'validator', filePath: 'eslint.config.mjs', root })
          ?.permissionDecision,
        'deny'
      )
    }
  })
})

test('END TO END: under a stable policy the hook asks about a listed rule file and says approvals are off', () => {
  withCheckout({
    approvals: APPROVALS_MODE.stable,
    files: {
      [`${FOLDER}/approval.json`]: recordText({ change: CHANGE }),
      [`${FOLDER}/proposal.md`]: proposalText()
    },
    use: ({ root }) => {
      const output = ask({ filePath: 'eslint.config.mjs', root })
      assert.equal(output?.permissionDecision, 'ask')
      assert.match(output.permissionDecisionReason, /Approvals are off/u)
    }
  })
})

test('END TO END: an approval of a change that is not open grants nothing', () => {
  withCheckout({
    files: {
      [`${FOLDER}/approval.json`]: recordText({ change: CHANGE }),
      [`${FOLDER}/proposal.md`]: proposalText({
        status: 'archived — 2026-12-05'
      })
    },
    use: ({ root }) => {
      const output = ask({ filePath: 'eslint.config.mjs', root })
      assert.equal(output?.permissionDecision, 'ask')
      assert.match(output.permissionDecisionReason, /grants nothing/)
    }
  })
})
