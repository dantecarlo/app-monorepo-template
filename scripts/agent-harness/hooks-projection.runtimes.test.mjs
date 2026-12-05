#!/usr/bin/env node
// ---------------------------------------------------------------------------
// hooks-projection.runtimes — the Codex CLI and OpenCode projections of
// `.agents/hooks.json`: `.codex/hooks.json`, whose PreToolUse commands
// import each guard's Codex adapter from the session's checkout, and one
// `.opencode/plugins/<name>.js` per guard, which re-exports its OpenCode
// plugin. The checker judges both like every other projection. The scratch
// trees sit in the OS temp directory (scripts/gate/scratch.mjs).
//
// Usage:
//   node --test scripts/agent-harness/hooks-projection.runtimes.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { withScratchTree } from '../gate/scratch.mjs'
import { checkProjection } from './check.mjs'
import { generateProjection } from './generate.mjs'
import {
  CODEX_HOOKS,
  HOOKS_SOURCE,
  OPENCODE_PLUGINS_DIRECTORY,
  readHookSource,
  renderCodexHooks,
  renderHooksProjection
} from './hooks-projection.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..')

const GUARD = 'scripts/agent-harness/write-guard'
const NO_FORCE = 'scripts/agent-harness/no-force'

const HOOK = {
  codex: {
    matcher: 'Bash|apply_patch',
    script: `${GUARD}/codex-hook.mjs`
  },
  event: 'PreToolUse',
  matcher: 'Bash|PowerShell|Edit|Write|NotebookEdit',
  name: 'write-guard',
  opencode: { plugin: `${GUARD}/opencode-plugin.mjs` },
  script: `${GUARD}/claude-hook.mjs`,
  timeout: 10
}

const PLUGIN = `${OPENCODE_PLUGINS_DIRECTORY}/write-guard.js`

const AGENT = {
  '.agents/agents/scratch-agent.agent.md': [
    '---',
    'name: scratch-agent',
    'description: A scratch agent used only by these tests.',
    'model: sonnet',
    'tools: Read',
    '---',
    '',
    '# Scratch',
    ''
  ].join('\n')
}

// `hook` without the runtime entries named in `keys`.
const without = ({ hook, keys }) =>
  Object.fromEntries(
    Object.entries(hook).filter(([key]) => !keys.includes(key))
  )

const sourceText = ({ hooks = [HOOK] } = {}) =>
  `${JSON.stringify({ hooks }, null, 2)}\n`

const inScratch = ({ files, use }) =>
  withScratchTree({
    files: { ...AGENT, ...files },
    prefix: 'agent-harness-runtimes-',
    use
  })

test('the committed source wires the write guard and the no-force hook into Codex, and leaves the reaper out', () => {
  const entries = JSON.parse(
    renderCodexHooks({ hooks: readHookSource({ root: REPO_ROOT }) })
  ).hooks.PreToolUse
  assert.deepEqual(
    entries.map(({ hooks, matcher }) => ({
      matcher,
      script: /(scripts\/[\w./-]+\.mjs)/u.exec(hooks[0].command)[1],
      timeout: hooks[0].timeout,
      type: hooks[0].type
    })),
    [
      {
        matcher: 'Bash|apply_patch',
        script: `${GUARD}/codex-hook.mjs`,
        timeout: 10,
        type: 'command'
      },
      {
        matcher: 'Bash',
        script: `${NO_FORCE}/codex-hook.mjs`,
        timeout: 5,
        type: 'command'
      }
    ]
  )
})

test('a Codex command finds the checkout with git, imports the adapter and exits 2 when it cannot', () => {
  const text = renderCodexHooks({ hooks: [HOOK] })
  const { command } = JSON.parse(text).hooks.PreToolUse[0].hooks[0]
  assert.ok(command.startsWith('node -e "'), command)
  assert.ok(command.endsWith('"'), command)
  assert.match(command, /'rev-parse','--show-toplevel'/u)
  assert.match(command, /\.main\(\)/u)
  assert.match(command, /process\.exit\(2\)/u)
  // Nothing a POSIX shell, cmd or PowerShell would expand inside the quotes.
  assert.doesNotMatch(
    command.slice('node -e "'.length, -1),
    /["$`%!]/u
  )
  assert.ok(text.endsWith('}\n'))
})

test('the committed source renders one OpenCode plugin per guard, re-exporting its plugin module', () => {
  const rendered = renderHooksProjection({ root: REPO_ROOT })
  const plugins = [...rendered.keys()]
    .filter((path) => path.startsWith(`${OPENCODE_PLUGINS_DIRECTORY}/`))
    .sort()
  assert.deepEqual(plugins, [
    `${OPENCODE_PLUGINS_DIRECTORY}/no-force.js`,
    PLUGIN
  ])
  assert.match(
    rendered.get(PLUGIN),
    /^export \{ default \} from '\.\.\/\.\.\/scripts\/agent-harness\/write-guard\/opencode-plugin\.mjs'$/mu
  )
})

test('the committed .codex/hooks.json and OpenCode plugins are what their source renders', () => {
  const rendered = renderHooksProjection({ root: REPO_ROOT })
  for (const path of [
    CODEX_HOOKS,
    PLUGIN,
    `${OPENCODE_PLUGINS_DIRECTORY}/no-force.js`
  ]) {
    assert.equal(
      readFileSync(join(REPO_ROOT, path), 'utf8').replaceAll('\r\n', '\n'),
      rendered.get(path),
      path
    )
  }
})

test('a source with no Codex or OpenCode wiring renders neither', () => {
  const claudeOnly = without({ hook: HOOK, keys: ['codex', 'opencode'] })
  inScratch({
    files: { [HOOKS_SOURCE]: sourceText({ hooks: [claudeOnly] }) },
    use: ({ root }) => {
      assert.deepEqual([...renderHooksProjection({ root }).keys()], [
        '.claude/settings.json'
      ])
    }
  })
})

for (const [name, hook] of [
  ['a codex entry that is no object', { ...HOOK, codex: 'Bash' }],
  ['a codex entry with an unknown key', { ...HOOK, codex: { ...HOOK.codex, timeout: 3 } }],
  ['a codex entry with no matcher', { ...HOOK, codex: { script: HOOK.codex.script } }],
  ['a codex entry with a blank matcher', { ...HOOK, codex: { ...HOOK.codex, matcher: ' ' } }],
  ['a codex script with a quote', { ...HOOK, codex: { ...HOOK.codex, script: 'scripts/a".mjs' } }],
  ['a codex script outside scripts/', { ...HOOK, codex: { ...HOOK.codex, script: '../x.mjs' } }],
  ['an opencode entry with no plugin', { ...HOOK, opencode: {} }],
  ['an opencode plugin with a parent segment', { ...HOOK, opencode: { plugin: 'scripts/../x.mjs' } }],
  [
    'runtime wiring on a SessionStart hook',
    { ...HOOK, event: 'SessionStart' }
  ]
]) {
  test(`a hook source with ${name} is refused, naming the file`, () => {
    inScratch({
      files: { [HOOKS_SOURCE]: sourceText({ hooks: [hook] }) },
      use: ({ root }) => {
        assert.throws(() => readHookSource({ root }), /\.agents\/hooks\.json/u)
      }
    })
  })
}

test('the generator writes the Codex hooks and the OpenCode plugin, and the checker passes them', () => {
  inScratch({
    files: { [HOOKS_SOURCE]: sourceText() },
    use: ({ root }) => {
      const written = generateProjection({ root })
      assert.ok(written.includes(CODEX_HOOKS))
      assert.ok(written.includes(PLUGIN))
      assert.deepEqual(checkProjection({ root }).failures, [])
    }
  })
})

test('a hand edit, a stray plugin and a deleted Codex hooks file are each drift', () => {
  inScratch({
    files: { [HOOKS_SOURCE]: sourceText() },
    use: ({ root }) => {
      generateProjection({ root })
      writeFileSync(join(root, PLUGIN), 'export default {}\n')
      writeFileSync(
        join(root, OPENCODE_PLUGINS_DIRECTORY, 'stray.js'),
        'export default {}\n'
      )
      rmSync(join(root, CODEX_HOOKS))
      assert.deepEqual(checkProjection({ root }).failures.sort(), [
        `changed: ${PLUGIN}`,
        `extra: ${OPENCODE_PLUGINS_DIRECTORY}/stray.js`,
        `missing: ${CODEX_HOOKS}`
      ])
    }
  })
})

test('Codex hooks whose source no longer wires Codex are drift', () => {
  inScratch({
    files: { [HOOKS_SOURCE]: sourceText() },
    use: ({ root }) => {
      generateProjection({ root })
      const withoutCodex = without({ hook: HOOK, keys: ['codex'] })
      writeFileSync(
        join(root, HOOKS_SOURCE),
        sourceText({ hooks: [withoutCodex] })
      )
      assert.ok(
        checkProjection({ root }).failures.includes(`extra: ${CODEX_HOOKS}`)
      )
    }
  })
})
