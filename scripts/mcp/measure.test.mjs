#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion for scripts/mcp/measure.mjs, the report that counts this
// machine's MCP-server processes and agent sessions. Every case reads an
// injected process table, shaped as the reaper's lister returns it, and an
// injected catalog: no case lists the real machine. The root package.json
// is read for the command and the suite that runs this file.
//
// Not covered: the real listing, which `pnpm mcp:measure` prints.
//
// Usage:
//   node --test scripts/mcp/measure.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  groupOf,
  mcpPackagesOf,
  measure,
  runMeasure,
  sessionsOf
} from './measure.mjs'

const REPO_ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
)
const KIB = 1024
const MIB = KIB * KIB
const DEFAULT_MIB = 10
const METRO_MIB = 40
const OTHER_METRO_MIB = 60
const NEXT_MIB = 25
const BUILD_MIB = 500
const EXPO_MIB = 51.25
const EXIT_REPORTED = 0
const EXIT_UNREADABLE = 1
const WINDOWS_NODE = '"C:\\Program Files\\nodejs\\node.exe"'
const POSIX_NODE = '/usr/local/bin/node'

const serverOf = ({
  area,
  entry,
  name,
  packageName,
  serverArgs,
  version
}) => ({
  area,
  args: ['scripts/mcp/launch.mjs', name],
  capability: 'mobile-expo',
  command: 'node',
  docs: ['docs/mcp.md'],
  entry,
  name,
  package: packageName,
  ...(serverArgs === undefined ? {} : { serverArgs }),
  version
})

const CATALOG_TEXT = JSON.stringify({
  servers: [
    serverOf({
      area: 'web',
      entry: 'dist/index.js',
      name: 'next-devtools',
      packageName: 'next-devtools-mcp',
      version: '0.4.0'
    }),
    serverOf({
      area: 'web',
      entry: 'dist/index.js',
      name: 'shadcn',
      packageName: 'shadcn',
      serverArgs: ['mcp'],
      version: '4.23.0'
    }),
    serverOf({
      area: 'mobile',
      entry: 'bin/expo-mcp.mjs',
      name: 'expo',
      packageName: 'expo-mcp',
      version: '0.2.4'
    }),
    serverOf({
      area: 'mobile',
      entry: 'dist/index.js',
      name: 'react-native-docs',
      packageName: 'react-native-docs-mcp',
      version: '0.2.1'
    })
  ]
})

const pids = { next: 100 }
const row = ({
  command,
  mib = DEFAULT_MIB,
  name = 'node.exe',
  ppid = 1
}) => {
  pids.next += 1
  return {
    bytes: mib * MIB,
    command,
    name,
    pid: pids.next,
    ppid,
    startMs: 0
  }
}

const packages = () =>
  mcpPackagesOf({ catalogText: CATALOG_TEXT }).packages

const groupOfRow = ({ ...fields }) =>
  groupOf({ packages: packages(), process: row(fields) })

const listOf =
  ({ processes }) =>
  async () =>
    processes

test('a launcher server is grouped by the name after launch.mjs, from a quoted Windows path and a POSIX path', () => {
  assert.equal(
    groupOfRow({
      command: `${WINDOWS_NODE} C:\\Users\\dev\\repo\\scripts\\mcp\\launch.mjs metro`
    }),
    'launch:metro'
  )
  assert.equal(
    groupOfRow({
      command: `${WINDOWS_NODE} "C:\\Users\\my dev\\repo\\scripts\\mcp\\launch.mjs" expo --dev-server-url http://localhost:8081`
    }),
    'launch:expo'
  )
  assert.equal(
    groupOfRow({
      command: `${POSIX_NODE} /home/dev/repo/scripts/mcp/launch.mjs next-devtools`,
      name: 'node'
    }),
    'launch:next-devtools'
  )
})

test('a server run straight from node_modules is grouped by its catalog package', () => {
  assert.equal(
    groupOfRow({
      command: `${WINDOWS_NODE} "C:\\repo\\node_modules\\expo-mcp\\bin\\expo-mcp.mjs" --dev-server-url http://localhost:8081`
    }),
    'direct:expo-mcp'
  )
  assert.equal(
    groupOfRow({
      command:
        'node /home/dev/.npm/_npx/ab12/node_modules/react-native-docs-mcp/dist/index.js',
      name: 'node'
    }),
    'direct:react-native-docs-mcp'
  )
})

test("a package with serverArgs counts only when its arguments start with them (shadcn's mcp)", () => {
  assert.equal(
    groupOfRow({
      command: `${POSIX_NODE} /repo/node_modules/shadcn/dist/index.js mcp`,
      name: 'node'
    }),
    'direct:shadcn'
  )
  assert.equal(
    groupOfRow({
      command: `${POSIX_NODE} /repo/node_modules/shadcn/dist/index.js add button`,
      name: 'node'
    }),
    null
  )
})

test('a process that only mentions the launcher or a package is no MCP server', () => {
  const others = [
    {
      command: '/bin/bash -c "node scripts/mcp/launch.mjs metro"',
      name: 'bash'
    },
    {
      command:
        '/usr/bin/python3 /repo/node_modules/expo-mcp/bin/expo-mcp.mjs',
      name: 'python3'
    },
    {
      command: `${POSIX_NODE} /repo/scripts/other.mjs scripts/mcp/launch.mjs metro`,
      name: 'node'
    },
    {
      command: `${POSIX_NODE} /repo/node_modules/vitest/vitest.mjs run node_modules/expo-mcp/x.test.mjs`,
      name: 'node'
    },
    {
      command: `${POSIX_NODE} --test scripts/mcp/launch.test.mjs`,
      name: 'node'
    }
  ]

  assert.deepEqual(
    others.map((fields) => groupOfRow(fields)),
    [null, null, null, null, null]
  )
})

test('measure counts each group and its memory, and a total over every group', () => {
  const processes = [
    row({
      command: `${WINDOWS_NODE} C:\\repo\\scripts\\mcp\\launch.mjs metro`,
      mib: METRO_MIB
    }),
    row({
      command: `${WINDOWS_NODE} C:\\other\\scripts\\mcp\\launch.mjs metro`,
      mib: OTHER_METRO_MIB
    }),
    row({
      command: `${WINDOWS_NODE} C:\\repo\\node_modules\\next-devtools-mcp\\dist\\index.js`,
      mib: NEXT_MIB
    }),
    row({
      command: `${WINDOWS_NODE} C:\\repo\\scripts\\build.mjs`,
      mib: BUILD_MIB
    })
  ]

  const { groups, total } = measure({ packages: packages(), processes })

  assert.deepEqual(groups, [
    { bytes: NEXT_MIB * MIB, count: 1, group: 'direct:next-devtools-mcp' },
    {
      bytes: (METRO_MIB + OTHER_METRO_MIB) * MIB,
      count: 2,
      group: 'launch:metro'
    }
  ])
  assert.deepEqual(total, {
    bytes: (METRO_MIB + OTHER_METRO_MIB + NEXT_MIB) * MIB,
    count: 3
  })
})

test('sessions count claude, codex and opencode by name, leaving out an Electron app and its helpers', () => {
  const desktop = row({
    command: '"C:\\Program Files\\WindowsApps\\Claude\\app\\Claude.exe"',
    name: 'Claude.exe'
  })
  const processes = [
    row({
      command:
        'C:\\Users\\dev\\AppData\\Roaming\\Claude\\claude-code\\2.1.330\\claude.exe --output-format stream-json',
      name: 'claude.exe'
    }),
    row({ command: '/home/dev/.local/bin/claude', name: 'claude' }),
    row({ command: 'codex.exe exec', name: 'codex.exe' }),
    row({ command: '/usr/local/bin/opencode', name: 'opencode' }),
    desktop,
    row({
      command:
        '"C:\\Program Files\\WindowsApps\\Claude\\app\\Claude.exe" --type=renderer',
      name: 'Claude.exe',
      ppid: desktop.pid
    }),
    row({ command: 'node cli.js', name: 'node.exe' })
  ]

  assert.deepEqual(sessionsOf({ processes }), {
    claude: 2,
    codex: 1,
    opencode: 1
  })
})

test('the report names the Windows lister and prints one line per group, the total and the sessions', async () => {
  const processes = [
    row({
      command: `${WINDOWS_NODE} C:\\repo\\scripts\\mcp\\launch.mjs expo`,
      mib: EXPO_MIB
    }),
    row({ command: 'claude.exe --print', name: 'claude.exe' })
  ]

  const run = await runMeasure({
    catalogText: CATALOG_TEXT,
    list: listOf({ processes }),
    platform: 'win32'
  })

  assert.equal(run.code, EXIT_REPORTED)
  assert.deepEqual(run.errors, [])
  assert.deepEqual(run.lines, [
    'mcp-measure: listed by Windows (Get-CimInstance Win32_Process), 2 processes',
    'launch:expo 1 51.3',
    'total 1 51.3',
    'sessions 1 claude=1 codex=0 opencode=0'
  ])
})

test('the report names the POSIX lister, and a machine with no MCP server prints a zero total', async () => {
  const run = await runMeasure({
    catalogText: CATALOG_TEXT,
    list: listOf({
      processes: [row({ command: '/sbin/init', name: 'init' })]
    }),
    platform: 'linux'
  })

  assert.equal(run.code, EXIT_REPORTED)
  assert.deepEqual(run.lines, [
    'mcp-measure: listed by POSIX (ps), 1 processes',
    'total 0 0.0',
    'sessions 0 claude=0 codex=0 opencode=0'
  ])
})

test('a list that cannot be read exits 1 with one stderr line and no report', async () => {
  const failing = await runMeasure({
    catalogText: CATALOG_TEXT,
    list: async () => {
      throw new Error('ps exited 1: no output')
    },
    platform: 'darwin'
  })
  const empty = await runMeasure({
    catalogText: CATALOG_TEXT,
    list: listOf({ processes: [] }),
    platform: 'win32'
  })

  assert.equal(failing.code, EXIT_UNREADABLE)
  assert.deepEqual(failing.lines, [])
  assert.deepEqual(failing.errors, [
    'mcp-measure: cannot read the process list: ps exited 1: no output'
  ])
  assert.equal(empty.code, EXIT_UNREADABLE)
  assert.deepEqual(empty.lines, [])
  assert.deepEqual(empty.errors, [
    'mcp-measure: cannot read the process list: the listing returned no process'
  ])
})

test('an unreadable catalog is named on stderr and launcher servers are still counted', async () => {
  const run = await runMeasure({
    catalogText: null,
    list: listOf({
      processes: [
        row({
          command: `${POSIX_NODE} /repo/scripts/mcp/launch.mjs metro`,
          name: 'node'
        })
      ]
    }),
    platform: 'linux'
  })

  assert.equal(run.code, EXIT_REPORTED)
  assert.deepEqual(run.errors, [
    'mcp-measure: .agents/contracts/mcp-servers.json is missing'
  ])
  assert.ok(
    run.lines.includes('launch:metro 1 10.0'),
    run.lines.join('\n')
  )
})

test('mcp:measure is a script of the root package.json, and mcp:launch:test runs this suite', () => {
  const { scripts } = JSON.parse(
    readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')
  )

  assert.equal(scripts['mcp:measure'], 'node scripts/mcp/measure.mjs')
  // The gate's mcp:launch:test step runs every suite of scripts/mcp/, this
  // one included (launch.test.mjs holds that the step is in the gate).
  assert.equal(
    scripts['mcp:launch:test'],
    'node --test scripts/mcp/*.test.mjs'
  )
})
