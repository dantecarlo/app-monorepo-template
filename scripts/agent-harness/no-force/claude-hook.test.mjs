#!/usr/bin/env node
// ---------------------------------------------------------------------------
// claude-hook — the Claude Code adapter of the no-force hook, end to end: a
// PreToolUse payload on stdin, a deny on stdout for a force option, and
// nothing for a tool it does not judge. It fails closed: stdin that is no
// JSON object, a Bash or PowerShell call with no command, a command nested
// past what it reads, and an engine that cannot load or throws, each get
// one line that denies and names the one recovery, "disableAllHooks".
//
// Usage:
//   node --test scripts/agent-harness/no-force/claude-hook.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { withScratchTree } from '../../gate/scratch.mjs'
import { LOADED_MODULES } from '../write-guard/claude-hook.constant.mjs'
import { answer } from './hook.mjs'

const FOLDER = 'scripts/agent-harness/no-force'
const GUARD_FOLDER = 'scripts/agent-harness/write-guard'
const REPO_ROOT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..'
)
const HOOK = join(REPO_ROOT, FOLDER, 'claude-hook.mjs')
const HOOK_BOUND_MS = 10_000

// The hook and every module it loads, copied at their own paths.
const hookTree = () =>
  Object.fromEntries(
    [
      ...[FOLDER, GUARD_FOLDER].flatMap((folder) =>
        readdirSync(join(REPO_ROOT, folder))
          .filter((name) => name.endsWith('.mjs') && !name.includes('.test.'))
          .map((name) => `${folder}/${name}`)
      ),
      ...LOADED_MODULES
    ].map((path) => [path, readFileSync(join(REPO_ROOT, path), 'utf8')])
  )

const runHook = ({ hook = HOOK, input }) =>
  spawnSync(process.execPath, [hook], {
    encoding: 'utf8',
    input,
    timeout: HOOK_BOUND_MS
  })

const payloadText = ({ command, tool = 'Bash' }) =>
  JSON.stringify({
    cwd: process.cwd(),
    hook_event_name: 'PreToolUse',
    tool_input: { command },
    tool_name: tool
  })

test('the hook denies a force option, naming the LAW', () => {
  const run = runHook({ input: payloadText({ command: 'git push -f' }) })
  assert.equal(run.status, 0)
  const output = JSON.parse(run.stdout).hookSpecificOutput
  assert.equal(output.hookEventName, 'PreToolUse')
  assert.equal(output.permissionDecision, 'deny')
  assert.match(
    output.permissionDecisionReason,
    /A check is never forced or skipped/u
  )
})

;[
  'for ((i=0;i<3;i++)); do rm -rf x$i; done',
  'files=( $(git ls-files) ); rm -rf x',
  '[[ x =~ "$(git push --force)" ]]',
  '[[ x == @("$(git push -f)"|b) ]]',
  'git push --force <<EOF',
  'ls apps/(group)/x.tsx && git push -f'
].forEach((command) => {
  test(`the hook denies \`${command}\`, a line bash runs or the reader cannot read`, () => {
    const run = runHook({ input: payloadText({ command }) })
    assert.equal(run.status, 0)
    assert.equal(
      JSON.parse(run.stdout).hookSpecificOutput.permissionDecision,
      'deny'
    )
  })
})

;[
  payloadText({ command: 'git push origin main' }),
  payloadText({ command: 'Get-ChildItem', tool: 'PowerShell' }),
  JSON.stringify({ tool_input: { file_path: 'a.md' }, tool_name: 'Read' })
].forEach((input) => {
  test(`the hook prints nothing for ${input}`, () => {
    const run = runHook({ input })
    assert.equal(run.status, 0)
    assert.equal(run.stdout, '')
  })
})

;[
  ['empty stdin', ''],
  ['malformed JSON', '{"tool_name": "Bash"'],
  ['a JSON array', '[]'],
  ['a JSON string', '"git push -f"'],
  ['JSON null', 'null'],
  ['a Bash call whose command is no string', JSON.stringify({ tool_input: { command: 7 }, tool_name: 'Bash' })],
  [
    'a PowerShell call with no command',
    JSON.stringify({ tool_input: {}, tool_name: 'PowerShell' })
  ],
  [
    'a command nested deeper than 16 levels',
    payloadText({ command: `${'eval '.repeat(17)}ls` })
  ]
].forEach(([name, input]) => {
  test(`the hook fails closed on ${name}: one line that denies, naming the recovery`, () => {
    const run = runHook({ input })
    assert.equal(run.status, 0)
    assert.equal(run.stdout.split('\n').length, 1)
    const output = JSON.parse(run.stdout).hookSpecificOutput
    assert.equal(output.permissionDecision, 'deny')
    assert.match(output.permissionDecisionReason, /"disableAllHooks": true/u)
  })
})

;[
  [
    'an engine that cannot load',
    async () => {
      throw new Error('cannot load')
    }
  ],
  [
    'an engine that throws',
    async () => ({
      decide: () => {
        throw new Error('broke')
      }
    })
  ]
].forEach(([name, load]) => {
  test(`${name} fails closed: one line that denies, naming the error and the recovery`, async () => {
    const out = await answer({
      load,
      text: payloadText({ command: 'git status' })
    })
    assert.equal(out.split('\n').length, 1)
    const output = JSON.parse(out).hookSpecificOutput
    assert.equal(output.permissionDecision, 'deny')
    assert.match(output.permissionDecisionReason, /cannot load|broke/u)
    assert.match(output.permissionDecisionReason, /"disableAllHooks": true/u)
  })
})

// The entry loads its body inside its one `try` and imports nothing else: a
// body, or a file the body loads at its top, that cannot load reaches the
// entry's own refusal.
;[
  `${FOLDER}/hook.mjs`,
  `${GUARD_FOLDER}/hook-io.mjs`,
  `${GUARD_FOLDER}/hook-io.constant.mjs`
].forEach((module) => {
  test(`a hook whose ${module} cannot load fails closed: one line that denies, naming the error and the recovery`, () => {
    withScratchTree({
      files: {
        ...hookTree(),
        // Its exports stay, or the import of a missing name fails first.
        [module]: `${readFileSync(join(REPO_ROOT, module), 'utf8')}\nthrow new Error('cannot load')\n`
      },
      prefix: 'no-force-hook-',
      use: ({ root }) => {
        const run = runHook({
          hook: join(root, FOLDER, 'claude-hook.mjs'),
          input: payloadText({ command: 'git status' })
        })
        assert.equal(run.status, 0, run.stderr)
        assert.equal(run.stdout.split('\n').length, 1)
        const output = JSON.parse(run.stdout).hookSpecificOutput
        assert.equal(output.permissionDecision, 'deny')
        assert.match(output.permissionDecisionReason, /cannot load/u)
        assert.match(
          output.permissionDecisionReason,
          /"disableAllHooks": true/u
        )
      }
    })
  })
})

// On a Node with no import.meta.main the entry must still run: a hook that
// runs nothing lets every call through. The copy spells it as that Node
// sees it.
test('a hook on a Node without import.meta.main still judges the call', () => {
  const entry = readFileSync(HOOK, 'utf8')
  assert.equal(
    entry.split('import.meta.main').length - 1,
    1,
    'the entry reads import.meta.main once'
  )
  withScratchTree({
    files: {
      ...hookTree(),
      [`${FOLDER}/claude-hook.mjs`]: entry.replace(
        'import.meta.main',
        'undefined'
      )
    },
    prefix: 'no-force-hook-',
    use: ({ root }) => {
      const run = runHook({
        hook: join(root, FOLDER, 'claude-hook.mjs'),
        input: payloadText({ command: 'git push -f' })
      })
      assert.equal(
        JSON.parse(run.stdout).hookSpecificOutput.permissionDecision,
        'deny'
      )
    }
  })
})
