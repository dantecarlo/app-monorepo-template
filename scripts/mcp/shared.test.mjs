#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion for `pnpm mcp:shared` (scripts/mcp/shared.mjs), which prints the
// user-level entries Claude Code, Codex and OpenCode need to reach the
// catalog's shared pins behind a machine's proxy, and writes nothing. Every
// case passes the catalog's text and the environment in; the process case
// runs the command over a scratch tree and compares the tree before and
// after. The rules of the shared list itself are the cases of
// scripts/verify-mcp-docs.test.mjs.
//
// Not covered: a client reaching a real proxy at the printed URLs.
//
// Usage:
//   node --test scripts/mcp/shared.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { withScratchTree } from '../gate/scratch.mjs'
import { runShared } from './shared.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..')
const COMMAND = join(HERE, 'shared.mjs')
const EXIT_PRINTED = 0
const EXIT_FAILED = 1
// Written out, never imported: the command's own constants would hide a
// wrong one.
const VARIABLE = 'ATL_MCP_SHARED_ORIGIN'
const CATALOG_PATH = '.agents/contracts/mcp-servers.json'
const ORIGIN = 'http://127.0.0.1:3710'
const CONFIG_PATH = '.mcp.json'
// A .mcp.json server named like the context7 pin, which overrides it.
const CLASHING_CONFIG = JSON.stringify({
  mcpServers: { context7: { args: ['context7.mjs'], command: 'node' } }
})

const CONTEXT7 = {
  entry: 'dist/index.js',
  name: 'context7',
  package: '@upstash/context7-mcp',
  version: '4.7.3'
}
const LOTTIE = {
  entry: 'dist/index.mjs',
  name: 'lottiefiles-creator',
  package: '@lottiefiles/creator-mcp',
  version: '0.2.3'
}
const EXPO_SERVER = {
  area: 'mobile',
  args: ['scripts/mcp/launch.mjs', 'expo'],
  capability: 'mobile-expo',
  command: 'node',
  docs: [],
  entry: 'bin/expo-mcp.mjs',
  name: 'expo',
  package: 'expo-mcp',
  version: '0.2.4'
}

const catalogTextOf = ({ shared }) =>
  JSON.stringify({
    servers: [EXPO_SERVER],
    ...(shared === undefined ? {} : { shared })
  })

const urlOf = ({ name, origin = ORIGIN }) =>
  `${origin}/servers/${name}/mcp`

const runWith = ({
  catalogText,
  configText = null,
  origin,
  shared = [CONTEXT7, LOTTIE]
} = {}) =>
  runShared({
    catalogText:
      catalogText === undefined ? catalogTextOf({ shared }) : catalogText,
    configText,
    env: origin === undefined ? {} : { [VARIABLE]: origin }
  })

const jsonLinesOf = ({ type }) => [
  '{',
  '  "context7": {',
  `    "type": "${type}",`,
  `    "url": "${urlOf({ name: 'context7' })}"`,
  '  },',
  '  "lottiefiles-creator": {',
  `    "type": "${type}",`,
  `    "url": "${urlOf({ name: 'lottiefiles-creator' })}"`,
  '  }',
  '}'
]

// Every file under `root` with its text, by its path.
const snapshotOf = ({ root }) =>
  Object.fromEntries(
    readdirSync(root, { recursive: true })
      .map((path) => String(path))
      .filter((path) => statSync(join(root, path)).isFile())
      .sort()
      .map((path) => [path, readFileSync(join(root, path), 'utf8')])
  )

const assertRefused = ({ run }) => {
  assert.equal(run.code, EXIT_FAILED)
  assert.deepEqual(run.lines, [])
  assert.equal(run.errors.length, 1, run.errors.join('\n'))
}

test('the entries of Claude Code, Codex and OpenCode name each shared pin at <origin>/servers/<name>/mcp', () => {
  const run = runWith({ origin: ORIGIN })

  assert.equal(run.code, EXIT_PRINTED)
  assert.deepEqual(run.errors, [])
  assert.deepEqual(run.lines, [
    `mcp-shared: the user-level entries of 2 shared server(s) at ${ORIGIN}, from ${VARIABLE}; this command writes nothing`,
    '',
    'Claude Code: the "mcpServers" object of ~/.claude.json',
    ...jsonLinesOf({ type: 'http' }),
    '',
    'Codex: ~/.codex/config.toml',
    '[mcp_servers.context7]',
    `url = "${urlOf({ name: 'context7' })}"`,
    '',
    '[mcp_servers.lottiefiles-creator]',
    `url = "${urlOf({ name: 'lottiefiles-creator' })}"`,
    '',
    'OpenCode: the "mcp" object of ~/.config/opencode/opencode.json',
    ...jsonLinesOf({ type: 'remote' })
  ])
})

test('an origin with a trailing slash prints the same URLs as one without', () => {
  const origin = 'https://proxy.example:8443'
  const bare = runWith({ origin })
  const slashed = runWith({ origin: `${origin}/` })

  assert.equal(slashed.code, EXIT_PRINTED)
  assert.deepEqual(slashed.lines, bare.lines)
  assert.ok(
    slashed.lines.includes(
      `url = "${urlOf({ name: 'context7', origin })}"`
    ),
    slashed.lines.join('\n')
  )
  assert.ok(
    slashed.lines.every((line) => !line.includes('//servers')),
    slashed.lines.join('\n')
  )
})

test('an unset or empty ATL_MCP_SHARED_ORIGIN exits 1 naming the variable, and prints no entry', () => {
  ;[undefined, ''].forEach((origin) => {
    const run = runWith({ origin })

    assertRefused({ run })
    assert.match(
      run.errors[0],
      /^mcp-shared: ATL_MCP_SHARED_ORIGIN is not set/u
    )
  })
})

test('an origin that is not an http or https origin exits 1 naming the variable, and prints no entry', () => {
  ;[
    '127.0.0.1:3710',
    'ftp://127.0.0.1:3710',
    'http://127.0.0.1:3710/servers',
    'http://127.0.0.1:3710/?token=1',
    'http://user:secret@127.0.0.1:3710'
  ].forEach((origin) => {
    const run = runWith({ origin })

    assertRefused({ run })
    assert.match(
      run.errors[0],
      /^mcp-shared: ATL_MCP_SHARED_ORIGIN is not an http or https origin/u
    )
    assert.ok(!run.errors[0].includes('secret'), run.errors[0])
  })
})

test('a catalog that cannot be read, or a shared list the gate refuses, exits 1 and prints no entry', () => {
  const missing = runWith({ catalogText: null, origin: ORIGIN })
  const refused = runWith({
    origin: ORIGIN,
    shared: [{ ...CONTEXT7, url: urlOf({ name: 'context7' }) }]
  })
  const clashing = runWith({
    configText: CLASHING_CONFIG,
    origin: ORIGIN,
    shared: [CONTEXT7]
  })
  const spawned = withScratchTree({
    files: {
      [CATALOG_PATH]: catalogTextOf({ shared: [CONTEXT7] }),
      [CONFIG_PATH]: CLASHING_CONFIG
    },
    prefix: 'mcp-shared-',
    use: ({ root }) =>
      spawnSync(process.execPath, [COMMAND, '--root', root], {
        encoding: 'utf8',
        env: { ...process.env, [VARIABLE]: ORIGIN }
      })
  })

  assertRefused({ run: missing })
  assert.deepEqual(missing.errors, [
    `mcp-shared: ${CATALOG_PATH} is missing`
  ])
  assertRefused({ run: refused })
  assert.match(
    refused.errors[0],
    /^mcp-shared: \.agents\/contracts\/mcp-servers\.json: the shared pin context7 has the field url; /u
  )
  assertRefused({ run: clashing })
  assert.match(
    clashing.errors[0],
    /^mcp-shared: \.mcp\.json: context7 is the name of a shared pin of /u
  )
  assert.equal(spawned.status, EXIT_FAILED, spawned.stdout)
  assert.equal(spawned.stdout, '')
  assert.match(spawned.stderr, /\.mcp\.json: context7 is the name/u)
})

test('a catalog with no shared pin says so and exits 0', () => {
  const run = runWith({ catalogText: catalogTextOf({}) })

  assert.equal(run.code, EXIT_PRINTED)
  assert.deepEqual(run.errors, [])
  assert.deepEqual(run.lines, [
    `mcp-shared: ${CATALOG_PATH} pins no shared server; there is nothing to print`
  ])
})

test('the command as a process prints the entries and writes nothing', () => {
  const { after, before, result } = withScratchTree({
    files: { [CATALOG_PATH]: catalogTextOf({ shared: [CONTEXT7] }) },
    prefix: 'mcp-shared-',
    use: ({ root }) => {
      const first = snapshotOf({ root })
      const ran = spawnSync(process.execPath, [COMMAND, '--root', root], {
        encoding: 'utf8',
        env: { ...process.env, [VARIABLE]: ORIGIN }
      })
      return { after: snapshotOf({ root }), before: first, result: ran }
    }
  })

  assert.equal(result.status, EXIT_PRINTED, result.stderr)
  assert.equal(result.stderr, '')
  assert.ok(
    result.stdout.includes(`url = "${urlOf({ name: 'context7' })}"`),
    result.stdout
  )
  assert.deepEqual(after, before)
})

test('mcp:shared is a script of the root package.json, and mcp:launch:test runs this suite', () => {
  const { scripts } = JSON.parse(
    readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')
  )

  assert.equal(scripts['mcp:shared'], 'node scripts/mcp/shared.mjs')
  // The gate's mcp:launch:test step runs every suite of scripts/mcp/, this
  // one included (launch.test.mjs holds that the step is in the gate).
  assert.equal(
    scripts['mcp:launch:test'],
    'node --test scripts/mcp/*.test.mjs'
  )
})
