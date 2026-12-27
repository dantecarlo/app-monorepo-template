#!/usr/bin/env node
// ---------------------------------------------------------------------------
// claude-hook — end to end: the real hook as Claude Code runs it, a
// PreToolUse payload on stdin and the committed policy and agent context of
// this checkout. A case whose answer depends on what no approval covers
// writes into a scratch checkout with no open SDD change (withCheckout), so
// no open change of this one decides it. The broken-guard cases run a copy
// of the hook from a scratch tree in the OS temp directory, which
// `withScratchTree` removes;
// the junction case builds its own scratch tree and removes it. No case
// imports the hook: each spawns it, and each checks it never prints allow
// (claude-hook.fixtures.mjs). The shell tools are claude-hook.shell.test.mjs's.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/claude-hook.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, readFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { withScratchTree } from '../../gate/scratch.mjs'
import {
  GUARD_DIRECTORY,
  HOOK,
  LOADED_MODULES,
  payloadFor,
  rawHookOutput,
  REPO_ROOT,
  RETIRED_GUARD_VARIABLE,
  spawnHook,
  withCheckout
} from './claude-hook.fixtures.mjs'
import { AGENT_CONTEXT_FILE, POLICY_FILE } from './policy.mjs'

// The environment that once silenced the guard, and its spelling.
const RETIRED_ENV = Object.freeze({
  [RETIRED_GUARD_VARIABLE.variable]: RETIRED_GUARD_VARIABLE.value
})
const RETIRED = `${RETIRED_GUARD_VARIABLE.variable}=${RETIRED_GUARD_VARIABLE.value}`

test('END TO END: in bypass mode an Edit into .claude is refused', () => {
  withCheckout({
    use: ({ root }) => {
      const output = spawnHook({
        input: payloadFor({
          cwd: root,
          filePath: join(root, '.claude', 'skills', 'sdd', 'SKILL.md'),
          permissionMode: 'bypassPermissions',
          tool: 'Edit'
        })
      })
      assert.equal(output?.permissionDecision, 'deny')
      assert.match(output.permissionDecisionReason, /a Bash command/u)
      assert.equal(
        spawnHook({
          input: payloadFor({
            cwd: root,
            filePath: join(root, 'AGENTS.md'),
            permissionMode: 'bypassPermissions',
            tool: 'Edit'
          })
        })?.permissionDecision,
        'ask'
      )
    }
  })
})

test('END TO END: the main session is asked before it writes AGENTS.md', () => {
  withCheckout({
    use: ({ root }) => {
      const output = spawnHook({
        input: payloadFor({ cwd: root, filePath: join(root, 'AGENTS.md') })
      })
      assert.equal(output?.hookEventName, 'PreToolUse')
      assert.equal(output.permissionDecision, 'ask')
      assert.match(output.permissionDecisionReason, /AGENTS\.md/)
      assert.match(
        output.permissionDecisionReason,
        /"A rule is not edited to fit the work"/
      )
    }
  })
})

;['Edit', 'NotebookEdit'].forEach((tool) => {
  test(`END TO END: ${tool} of a rule file asks the main session too`, () => {
    withCheckout({
      use: ({ root }) => {
        const output = spawnHook({
          input: payloadFor({
            cwd: root,
            filePath: join(root, '.claude', 'skills', 'sdd', 'SKILL.md'),
            tool
          })
        })
        assert.equal(output?.permissionDecision, 'ask')
      }
    })
  })
})

test('END TO END: the main session writes a file no rule names, and the hook prints nothing', () => {
  assert.equal(
    spawnHook({
      input: payloadFor({ filePath: join(REPO_ROOT, 'docs', 'notes.md') })
    }),
    null
  )
})

test('END TO END: a validator write into the repository is denied', () => {
  const output = spawnHook({
    input: payloadFor({
      agent: 'validator',
      filePath: join(REPO_ROOT, 'docs', 'notes.md')
    })
  })
  assert.equal(output?.permissionDecision, 'deny')
  assert.match(output.permissionDecisionReason, /validator is read-only/)
})

test('END TO END: a validator write under the OS temp dir prints nothing', () => {
  assert.equal(
    spawnHook({
      input: payloadFor({
        agent: 'validator',
        filePath: join(tmpdir(), 'write-guard-probe.log')
      })
    }),
    null
  )
})

test('END TO END: sdd-steward is asked before a rule file and left alone elsewhere', () => {
  withCheckout({
    use: ({ root }) => {
      assert.equal(
        spawnHook({
          input: payloadFor({
            agent: 'sdd-steward',
            cwd: root,
            filePath: join(root, 'AGENTS.md')
          })
        })?.permissionDecision,
        'ask'
      )
      assert.equal(
        spawnHook({
          input: payloadFor({
            agent: 'sdd-steward',
            cwd: root,
            filePath: join(root, 'openspec', 'changes', 'x', 'tasks.md')
          })
        }),
        null
      )
    }
  })
})

;['refs/heads/x 2a35076', '', '42', 'null', '[]'].forEach((input) => {
  test(`END TO END: stdin that is not a JSON payload fails closed, naming the recovery: ${JSON.stringify(input)}`, () => {
    const output = spawnHook({ input })
    assert.equal(output?.permissionDecision, 'deny')
    assert.match(
      output.permissionDecisionReason,
      /cannot read its payload/u
    )
    assert.match(
      output.permissionDecisionReason,
      /"disableAllHooks": true/u
    )
  })
})

test(`END TO END: ${RETIRED} in the environment no longer silences the hook`, () => {
  withCheckout({
    use: ({ root }) => {
      assert.equal(
        spawnHook({
          env: RETIRED_ENV,
          input: payloadFor({
            agent: 'validator',
            cwd: root,
            filePath: join(root, 'AGENTS.md')
          })
        })?.permissionDecision,
        'deny'
      )
      assert.equal(
        spawnHook({
          env: RETIRED_ENV,
          input: payloadFor({
            cwd: root,
            filePath: join(root, 'AGENTS.md')
          })
        })?.permissionDecision,
        'ask'
      )
    }
  })
})

// The hook and every module it loads, copied at their own paths, with
// the committed agent context and a policy that does not parse.
const brokenPolicyTree = () => ({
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
  [POLICY_FILE]: '{ "ruleFiles": '
})

test('END TO END: a policy that does not parse asks the main session and refuses the validator', () => {
  withScratchTree({
    files: brokenPolicyTree(),
    prefix: 'write-guard-hook-',
    use: ({ root }) => {
      const hook = join(root, GUARD_DIRECTORY, 'claude-hook.mjs')
      const main = spawnHook({
        hook,
        input: payloadFor({
          cwd: root,
          filePath: join(root, 'docs', 'a.md')
        })
      })
      assert.equal(main?.permissionDecision, 'ask')
      assert.match(main.permissionDecisionReason, /could not judge/)
      assert.match(main.permissionDecisionReason, /write-guard\.json/)
      const validator = spawnHook({
        hook,
        input: payloadFor({
          agent: 'validator',
          cwd: root,
          filePath: join(root, 'docs', 'a.md')
        })
      })
      assert.equal(validator?.permissionDecision, 'deny')
    }
  })
})

test('END TO END: an engine that fails to load asks the main session and refuses the validator', () => {
  withScratchTree({
    files: {
      ...brokenPolicyTree(),
      [POLICY_FILE]: readFileSync(join(REPO_ROOT, POLICY_FILE), 'utf8'),
      [`${GUARD_DIRECTORY}/decide.mjs`]: 'export const decide = ('
    },
    prefix: 'write-guard-hook-',
    use: ({ root }) => {
      const hook = join(root, GUARD_DIRECTORY, 'claude-hook.mjs')
      const input = ({ agent }) =>
        payloadFor({
          agent,
          cwd: root,
          filePath: join(root, 'docs', 'a.md')
        })
      const main = spawnHook({ hook, input: input({}) })
      assert.equal(main?.permissionDecision, 'ask')
      assert.match(main.permissionDecisionReason, /crashed/)
      assert.match(
        main.permissionDecisionReason,
        /"disableAllHooks": true in the git-ignored \.claude\/settings\.local\.json/
      )
      assert.ok(
        !main.permissionDecisionReason.includes(
          RETIRED_GUARD_VARIABLE.variable
        ),
        main.permissionDecisionReason
      )
      assert.equal(
        spawnHook({ hook, input: input({ agent: 'validator' }) })
          ?.permissionDecision,
        'deny'
      )
      assert.equal(
        spawnHook({
          env: RETIRED_ENV,
          hook,
          input: input({ agent: 'validator' })
        })?.permissionDecision,
        'deny'
      )
    }
  })
})

;[
  `${GUARD_DIRECTORY}/policy.mjs`,
  'scripts/manifest.mjs',
  'scripts/manifest.constant.mjs',
  'scripts/manifest-owners.mjs',
  'scripts/manifest-owners.constant.mjs'
].forEach((module) => {
  test(`END TO END: a hook whose ${module} cannot load refuses the validator, ${RETIRED} in its environment or not`, () => {
    withScratchTree({
      files: {
        ...brokenPolicyTree(),
        [POLICY_FILE]: readFileSync(join(REPO_ROOT, POLICY_FILE), 'utf8'),
        [module]: "throw new Error('cannot load')\n"
      },
      prefix: 'write-guard-hook-',
      use: ({ root }) => {
        const hook = join(root, GUARD_DIRECTORY, 'claude-hook.mjs')
        const input = payloadFor({
          agent: 'validator',
          cwd: root,
          filePath: join(root, 'AGENTS.md')
        })
        assert.equal(
          spawnHook({ hook, input })?.permissionDecision,
          'deny'
        )
        assert.equal(
          spawnHook({ env: RETIRED_ENV, hook, input })?.permissionDecision,
          'deny'
        )
      }
    })
  })
})

// The entry loads its body inside its one `try` and imports nothing else: a
// body, or a file the body loads at its top, that cannot load reaches the
// entry's own refusal. The entry has read no payload, so it cannot tell a
// subagent from the main session, and it refuses both.
;[
  `${GUARD_DIRECTORY}/hook.mjs`,
  `${GUARD_DIRECTORY}/hook.constant.mjs`,
  `${GUARD_DIRECTORY}/hook-io.mjs`,
  `${GUARD_DIRECTORY}/hook-io.constant.mjs`
].forEach((module) => {
  test(`END TO END: a hook whose ${module} cannot load refuses every caller, naming the error and the recovery`, () => {
    withScratchTree({
      files: {
        ...brokenPolicyTree(),
        [POLICY_FILE]: readFileSync(join(REPO_ROOT, POLICY_FILE), 'utf8'),
        // Its exports stay, or the import of a missing name fails first.
        [module]: `${readFileSync(join(REPO_ROOT, module), 'utf8')}\nthrow new Error('cannot load')\n`
      },
      prefix: 'write-guard-hook-',
      use: ({ root }) => {
        const hook = join(root, GUARD_DIRECTORY, 'claude-hook.mjs')
        ;[{}, { agent: 'validator' }].forEach((caller) => {
          const output = spawnHook({
            hook,
            input: payloadFor({
              ...caller,
              cwd: root,
              filePath: join(root, 'docs', 'a.md')
            })
          })
          assert.equal(output?.permissionDecision, 'deny')
          assert.match(output.permissionDecisionReason, /cannot load/)
          assert.match(
            output.permissionDecisionReason,
            /"disableAllHooks": true in the git-ignored \.claude\/settings\.local\.json/
          )
        })
      }
    })
  })
})

// On a Node with no import.meta.main the entry must still run: a hook that
// runs nothing lets every call through. The copy spells it as that Node
// sees it.
test('END TO END: a hook on a Node without import.meta.main still judges the call', () => {
  const entry = readFileSync(HOOK, 'utf8')
  const spellings = entry.split('import.meta.main').length - 1
  assert.equal(spellings, 1, 'the entry reads import.meta.main once')
  withScratchTree({
    files: {
      ...brokenPolicyTree(),
      [POLICY_FILE]: readFileSync(join(REPO_ROOT, POLICY_FILE), 'utf8'),
      [`${GUARD_DIRECTORY}/claude-hook.mjs`]: entry.replace(
        'import.meta.main',
        'undefined'
      )
    },
    prefix: 'write-guard-hook-',
    use: ({ root }) => {
      // The hook's scratch tree is no checkout, so the target sits in one.
      withCheckout({
        use: ({ root: checkout }) => {
          const output = spawnHook({
            hook: join(root, GUARD_DIRECTORY, 'claude-hook.mjs'),
            input: payloadFor({
              cwd: checkout,
              filePath: join(checkout, 'AGENTS.md')
            })
          })
          assert.equal(output?.permissionDecision, 'ask')
        }
      })
    }
  })
})

// A junction is a link the file tools write through. Removing the scratch
// tree removes the junctions, never what they point at.
test('Given a junction to a rule folder, when the main session or a read-only agent writes through it, then the guard asks or refuses', () => {
  withScratchTree({
    files: { 'repo/.agents/contracts/write-guard.json': '{}' },
    prefix: 'write-guard-junction-',
    use: ({ root: scratch }) => {
      const repo = join(scratch, 'repo')
      mkdirSync(join(repo, '.git'))
      symlinkSync(
        join(repo, '.agents', 'contracts'),
        join(repo, 'notes'),
        'junction'
      )
      symlinkSync(
        join(repo, '.agents'),
        join(scratch, 'into-agents'),
        'junction'
      )
      assert.equal(
        spawnHook({
          input: payloadFor({
            cwd: repo,
            filePath: join(repo, 'notes', 'write-guard.json')
          })
        })?.permissionDecision,
        'ask'
      )
      assert.equal(
        spawnHook({
          input: payloadFor({
            agent: 'validator',
            cwd: repo,
            filePath: join(
              scratch,
              'into-agents',
              'contracts',
              'write-guard.json'
            )
          })
        })?.permissionDecision,
        'deny'
      )
    }
  })
})

// Every case asserts it through spawnHook too; this one runs its own calls,
// so it holds whichever cases run beside it.
test('END TO END: the hook never prints allow', () => {
  const printed = [
    payloadFor({ filePath: join(REPO_ROOT, 'AGENTS.md') }),
    payloadFor({ filePath: join(REPO_ROOT, 'docs', 'notes.md') }),
    payloadFor({
      agent: 'validator',
      filePath: join(REPO_ROOT, 'docs', 'notes.md')
    }),
    payloadFor({
      agent: 'validator',
      filePath: join(tmpdir(), 'write-guard-probe.log')
    })
  ].map((input) => rawHookOutput({ input }))
  assert.ok(
    printed.some((output) => output !== ''),
    'no verdict printed'
  )
  assert.deepEqual(
    printed.filter((output) => output.includes('"allow"')),
    []
  )
})
