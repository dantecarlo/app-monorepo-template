#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion for scripts/mcp/launch.mjs, the command every catalog MCP server
// runs. The area gate is checked as a pure function; the launcher itself
// runs as a process over a scratch tree that holds a copy of it, of the
// catalog reader and the reaper modules it imports, a catalog, a stand-in
// for the reaper's command that records its argv, throws or never ends, and
// a temp directory of its own, where the sweep's stamp and lock live. An
// installed tree also holds a node_modules with the fixture entry, which
// records its argv, its pid and whether the stand-in ran before it, and
// with the two files of `@app/tooling` the reaper modules import; a tree
// that is not installed has no node_modules at all. The sweep's lock
// takeover runs in this process with an injected runner and holder check.
// The committed catalog is read for each server's entry path, and every
// server is run against a scratch copy that installed none of them: no real
// server is ever started, since the template installs none, and the real
// reaper never runs.
//
// Usage:
//   node --test scripts/mcp/launch.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, resolve, sep } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { parseCatalog } from '../mcp-docs.detect.mjs'
import {
  entryPathOf,
  startsIn,
  SWEEP_BOUND_MS,
  SWEEP_LOCK,
  SWEEP_LOCK_STALE_MS,
  SWEEP_OUTCOME,
  SWEEP_STAMP,
  sweepOrphans
} from './launch.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..')
const CATALOG = '.agents/contracts/mcp-servers.json'
const LAUNCHER = 'scripts/mcp/launch.mjs'
const DETECTOR = 'scripts/mcp-docs.detect.mjs'
const RECORD = 'record.json'
const REAPER_RECORD = 'reaper.jsonl'
const TEMP_DIR = 'tmp'
const REAPER_DIR = 'scripts/agent-harness/reaper'
const REAPER_ENTRY = `${REAPER_DIR}/reap.mjs`
const REAPER_MODULES = [
  'bounded-child.mjs',
  'lock.mjs',
  'session-start.mjs'
]
const TOOLING_FILES = [
  'package.json',
  'src/process-tree.mjs',
  'src/remove-path.mjs'
]
const SWEEP_ARGV = ['--kill', '--quiet']
const MINUTE_MS = 60_000
const STALE_STAMP_MINUTES = 11
const FRESH_STAMP_MINUTES = 2
// How long the recording stand-in runs, so two launchers overlap.
const REAPER_WAIT_MS = 300
// The pid a lock names for a holder the injected check reads as ended.
const ENDED_PID = 4242
// What a launcher past its sweep's bound may still take to start its entry.
const START_SLACK_MS = 4000
const EXIT_OK = 0
const EXIT_FAILED = 1
const PROCESS_GUARD_MS = 20_000

const FIXTURE = {
  area: 'mobile',
  args: [LAUNCHER, 'fixture'],
  capability: 'mobile-expo',
  command: 'node',
  docs: [],
  entry: 'bin/server.mjs',
  name: 'fixture',
  package: 'fixture-mcp',
  serverArgs: ['mcp', '--stdio'],
  version: '1.0.0'
}
const FIXTURE_ENTRY = join(
  'node_modules',
  'fixture-mcp',
  'bin',
  'server.mjs'
)
// The fixture server: it records what it ran with and whether the reaper's
// stand-in had run, then ends.
const fixtureSource = [
  "import { existsSync, writeFileSync } from 'node:fs'",
  'writeFileSync(',
  '  process.env.FIXTURE_RECORD,',
  '  JSON.stringify({',
  '    argv: process.argv,',
  '    pid: process.pid,',
  '    swept: existsSync(process.env.REAPER_RECORD)',
  '  })',
  ')'
].join('\n')

// The stand-ins for the reaper's command. Each writes a line to stdout and
// one to stderr, which the launcher keeps off its own; `records` appends its
// argv to REAPER_RECORD and waits REAPER_WAIT_MS, `throws` exits 1, `hangs`
// never ends.
const NOISE = [
  "process.stdout.write('reap: stand-in stdout\\n')",
  "process.stderr.write('reap: stand-in stderr\\n')"
]
const REAPERS = {
  hangs: [...NOISE, 'setInterval(() => {}, 1000)'].join('\n'),
  records: [
    "import { appendFileSync } from 'node:fs'",
    ...NOISE,
    'appendFileSync(',
    '  process.env.REAPER_RECORD,',
    "  JSON.stringify(process.argv.slice(2)) + '\\n'",
    ')',
    'await new Promise((done) =>',
    '  setTimeout(done, Number(process.env.REAPER_WAIT_MS ?? 0))',
    ')'
  ].join('\n'),
  throws: [...NOISE, "throw new Error('stand-in reaper failed')"].join(
    '\n'
  )
}

const scratchRoots = []
after(() =>
  scratchRoots.forEach((root) => rmSync(root, { recursive: true }))
)

const write = ({ path, root, text }) => {
  const target = join(root, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, text)
}

// The constant file beside a module, `<stem>.constant.mjs`, which it imports.
const constantFileOf = ({ path }) =>
  join(dirname(path), `${path.split(/[\\/]/u).at(-1).split('.')[0]}.constant.mjs`)

// A module, with the constant file beside it when it has one.
const copy = ({ from, root, to = from }) => {
  mkdirSync(dirname(join(root, to)), { recursive: true })
  copyFileSync(join(REPO_ROOT, from), join(root, to))
  const constants = constantFileOf({ path: from })
  if (from.endsWith('.mjs') && existsSync(join(REPO_ROOT, constants))) {
    copyFileSync(join(REPO_ROOT, constants), join(root, constantFileOf({ path: to })))
  }
}

// A scratch tree holding the launcher, the reader and the reaper modules it
// imports, copied from this checkout, `catalog` as its catalog text, the
// `reaper` stand-in as the reaper's command and an empty temp directory;
// when `installed`, a node_modules with `@app/tooling` and the fixture
// entry.
const treeOf = ({ catalog, installed = false, reaper = 'records' }) => {
  const root = mkdtempSync(join(tmpdir(), 'mcp-launch-test-'))
  scratchRoots.push(root)
  ;[
    LAUNCHER,
    DETECTOR,
    ...REAPER_MODULES.map((name) => `${REAPER_DIR}/${name}`)
  ].forEach((path) => copy({ from: path, root }))
  write({ path: CATALOG, root, text: catalog })
  write({ path: REAPER_ENTRY, root, text: REAPERS[reaper] })
  mkdirSync(join(root, TEMP_DIR))
  if (installed) {
    TOOLING_FILES.forEach((file) =>
      copy({
        from: `packages/tooling/${file}`,
        root,
        to: `node_modules/@app/tooling/${file}`
      })
    )
    write({ path: FIXTURE_ENTRY, root, text: fixtureSource })
  }
  return root
}

const fixtureTree = ({ installed = true, reaper } = {}) =>
  treeOf({
    catalog: JSON.stringify({ servers: [FIXTURE] }),
    installed,
    reaper
  })

// The environment of this process, its temp directory the tree's, without
// ATL_MCP_AREA unless `area` names it.
const envOf = ({ area, record, root, waitMs = 0 }) => {
  const temp = join(root, TEMP_DIR)
  const env = {
    ...process.env,
    FIXTURE_RECORD: record,
    REAPER_RECORD: join(root, REAPER_RECORD),
    REAPER_WAIT_MS: String(waitMs),
    TEMP: temp,
    TMP: temp,
    TMPDIR: temp
  }
  delete env.ATL_MCP_AREA
  return area === undefined ? env : { ...env, ATL_MCP_AREA: area }
}

const launch = ({ area, extra = [], name, record = '', root }) =>
  spawnSync(process.execPath, [join(root, LAUNCHER), name, ...extra], {
    cwd: root,
    encoding: 'utf8',
    env: envOf({ area, record, root }),
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: PROCESS_GUARD_MS
  })

// Starts the fixture through the launcher without waiting, its record at
// `record`; resolves { pid, status, stderr, stdout } once it closes.
const launchAsync = ({ record, root, waitMs }) =>
  new Promise((done) => {
    const child = spawn(
      process.execPath,
      [join(root, LAUNCHER), FIXTURE.name],
      {
        cwd: root,
        env: envOf({ record, root, waitMs }),
        stdio: ['ignore', 'pipe', 'pipe']
      }
    )
    const out = { stderr: '', stdout: '' }
    child.stdout.on('data', (chunk) => (out.stdout += chunk))
    child.stderr.on('data', (chunk) => (out.stderr += chunk))
    child.on('close', (status) => done({ ...out, pid: child.pid, status }))
  })

const stderrLines = ({ run }) =>
  run.stderr.split(/\r?\n/u).filter((line) => line !== '')

const recordOf = ({ record }) => JSON.parse(readFileSync(record, 'utf8'))

const stampPathOf = ({ root }) => join(root, TEMP_DIR, SWEEP_STAMP)

const writeStamp = ({ at, root }) =>
  writeFileSync(stampPathOf({ root }), `${at}\n`)

// Whether the tree's stamp says a sweep ended within the last minute.
const stampIsFresh = ({ root }) => {
  const age =
    Date.now() - Number(readFileSync(stampPathOf({ root }), 'utf8').trim())
  return age >= 0 && age < MINUTE_MS
}

// The argv of every run of the reaper's stand-in, in order.
const reaperRunsOf = ({ root }) =>
  existsSync(join(root, REAPER_RECORD))
    ? readFileSync(join(root, REAPER_RECORD), 'utf8')
        .split(/\r?\n/u)
        .filter((line) => line !== '')
        .map((line) => JSON.parse(line))
    : []

const committedServers = () =>
  parseCatalog({ text: readFileSync(join(REPO_ROOT, CATALOG), 'utf8') })
    .servers

test('the area gate starts a server when ATL_MCP_AREA is unset, empty or names its area, and holds it otherwise', () => {
  ;[undefined, '', '  ', 'web', 'web,mobile', ' Web , mobile '].forEach(
    (value) =>
      assert.equal(
        startsIn({ area: 'web', value }),
        true,
        `ATL_MCP_AREA=${JSON.stringify(value)} holds a web server`
      )
  )
  ;['mobile', 'none', 'mobile,none'].forEach((value) =>
    assert.equal(
      startsIn({ area: 'web', value }),
      false,
      `ATL_MCP_AREA=${JSON.stringify(value)} starts a web server`
    )
  )
})

test('the area gate holds every server for a list of unknown words, and starts all for separators alone', () => {
  ;['desktop', 'we b', 'mobile;web'].forEach((value) =>
    assert.equal(startsIn({ area: 'web', value }), false, value)
  )
  ;[',', ' ', ' , '].forEach((value) =>
    assert.equal(startsIn({ area: 'mobile', value }), true, value)
  )
})

test('an unknown area in ATL_MCP_AREA is named on stderr with the valid ones, and the gate decides as before', () => {
  const root = fixtureTree()
  const record = join(root, 'record.json')
  const unknown =
    'mcp-launch: ATL_MCP_AREA names the unknown area(s) desktop, we b; ' +
    'the areas are web, mobile and none'

  const held = launch({
    area: 'desktop,we b',
    name: 'fixture',
    record,
    root
  })

  assert.equal(held.status, EXIT_OK, held.stderr)
  assert.deepEqual(stderrLines({ run: held }), [
    unknown,
    'mcp-launch: fixture not started: its area is mobile, and ATL_MCP_AREA is desktop,we b'
  ])
  assert.equal(existsSync(record), false, 'the fixture entry ran')

  const started = launch({
    area: 'Mobile,desktop',
    name: 'fixture',
    record,
    root
  })

  assert.equal(started.status, EXIT_OK, started.stderr)
  assert.deepEqual(stderrLines({ run: started }), [
    'mcp-launch: ATL_MCP_AREA names the unknown area(s) desktop; the areas ' +
      'are web, mobile and none'
  ])
  assert.equal(JSON.parse(readFileSync(record, 'utf8')).pid, started.pid)
})

test('a server outside ATL_MCP_AREA exits 0 at once with one line naming it and its area', () => {
  const root = fixtureTree()
  const record = join(root, 'record.json')

  const run = launch({ area: 'web', name: 'fixture', record, root })

  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.deepEqual(stderrLines({ run }), [
    'mcp-launch: fixture not started: its area is mobile, and ATL_MCP_AREA is web'
  ])
  assert.equal(run.stdout, '')
  assert.equal(existsSync(record), false, 'the fixture entry ran')
  assert.deepEqual(reaperRunsOf({ root }), [], 'the held server swept')
  assert.equal(existsSync(stampPathOf({ root })), false)
})

test('in a tree with no node_modules a held server exits 0 and a server of the session names pnpm install', () => {
  const root = fixtureTree({ installed: false })
  assert.equal(existsSync(join(root, 'node_modules')), false)

  const held = launch({ area: 'web', name: FIXTURE.name, root })

  assert.equal(held.status, EXIT_OK, held.stderr)
  assert.deepEqual(stderrLines({ run: held }), [
    'mcp-launch: fixture not started: its area is mobile, and ATL_MCP_AREA is web'
  ])

  const missing = launch({ area: 'mobile', name: FIXTURE.name, root })

  assert.equal(missing.status, EXIT_FAILED, missing.stderr)
  assert.deepEqual(stderrLines({ run: missing }), [
    'mcp-launch: fixture cannot start: ' +
      'node_modules/fixture-mcp/bin/server.mjs is not installed; ' +
      'run `pnpm install`'
  ])
  assert.deepEqual(reaperRunsOf({ root }), [], 'the reaper ran')
})

test("the launcher imports the pinned entry in its own process with the server's argv", () => {
  const root = fixtureTree()
  const record = join(root, 'record.json')

  const run = launch({
    extra: ['--dev-server-url', 'http://localhost:8081'],
    name: 'fixture',
    record,
    root
  })

  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(run.stderr, '')
  const seen = JSON.parse(readFileSync(record, 'utf8'))
  assert.deepEqual(seen.argv, [
    process.execPath,
    join(root, FIXTURE_ENTRY),
    'mcp',
    '--stdio',
    '--dev-server-url',
    'http://localhost:8081'
  ])
  assert.equal(seen.pid, run.pid, 'the entry ran in another process')
})

test('the launcher starts a server whose area ATL_MCP_AREA names', () => {
  const root = fixtureTree()
  const record = join(root, 'record.json')

  const run = launch({ area: 'web,mobile', name: 'fixture', record, root })

  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(JSON.parse(readFileSync(record, 'utf8')).pid, run.pid)
})

test('every catalog server resolves to its entry file inside its package', () => {
  const root = mkdtempSync(join(tmpdir(), 'mcp-launch-shape-'))
  scratchRoots.push(root)
  const servers = committedServers()
  assert.ok(servers.length > 0, 'the committed catalog lists no server')
  servers.forEach((server) => {
    const path = entryPathOf({ root, server })
    const packageDir = join(root, 'node_modules', server.packageName)
    assert.ok(isAbsolute(path), `${server.name}: ${path} is not absolute`)
    assert.ok(
      path.startsWith(`${packageDir}${sep}`),
      `${server.name}: ${path} is not inside ${packageDir}`
    )
    assert.equal(path, join(packageDir, ...server.entry.split('/')))
  })
})

test('an unknown server name exits 1, naming it and the command to run', () => {
  const root = treeOf({
    catalog: readFileSync(join(REPO_ROOT, CATALOG), 'utf8')
  })

  const run = launch({ name: 'no-such-server', root })

  assert.equal(run.status, EXIT_FAILED, run.stderr)
  assert.deepEqual(stderrLines({ run }), [
    'mcp-launch: no-such-server is not a server of ' +
      '.agents/contracts/mcp-servers.json; run `pnpm verify:mcp-docs` to see why'
  ])
})

test('a server whose entry is not installed exits 1, naming it and pnpm install', () => {
  const root = treeOf({
    catalog: readFileSync(join(REPO_ROOT, CATALOG), 'utf8')
  })
  committedServers().forEach((server) => {
    const run = launch({ name: server.name, root })
    assert.equal(run.status, EXIT_FAILED, `${server.name}: ${run.stderr}`)
    assert.deepEqual(stderrLines({ run }), [
      `mcp-launch: ${server.name} cannot start: ` +
        `node_modules/${server.packageName}/${server.entry} is not ` +
        'installed; run `pnpm install`'
    ])
  })
})

test('the root package runs this suite from validate', () => {
  const { scripts } = JSON.parse(
    readFileSync(join(REPO_ROOT, 'package.json'), 'utf8')
  )
  assert.equal(
    scripts['mcp:launch:test'],
    'node --test scripts/mcp/*.test.mjs'
  )
  // validate runs the gate registry, so the suite is one of its steps, and
  // one the standard profile, the one CI runs, runs.
  const { steps } = JSON.parse(
    readFileSync(join(REPO_ROOT, '.agents/contracts/gates.json'), 'utf8')
  )
  assert.ok(
    steps.some(
      ({ id, profile }) =>
        id === 'mcp:launch:test' && profile === 'standard'
    ),
    'no standard step of .agents/contracts/gates.json runs mcp:launch:test'
  )
})

test('the launcher sweeps orphans once when its stamp is missing or stale', () => {
  const root = fixtureTree()
  const record = join(root, RECORD)

  const missing = launch({ name: FIXTURE.name, record, root })

  assert.equal(missing.status, EXIT_OK, missing.stderr)
  assert.equal(missing.stdout, '')
  assert.equal(missing.stderr, '')
  assert.deepEqual(reaperRunsOf({ root }), [SWEEP_ARGV])
  assert.equal(recordOf({ record }).swept, true, 'the entry ran first')
  assert.ok(stampIsFresh({ root }), 'the sweep left no fresh stamp')

  rmSync(join(root, REAPER_RECORD))
  writeStamp({ at: Date.now() - STALE_STAMP_MINUTES * MINUTE_MS, root })
  const stale = launch({ name: FIXTURE.name, record, root })

  assert.equal(stale.status, EXIT_OK, stale.stderr)
  assert.equal(stale.stdout, '')
  assert.deepEqual(reaperRunsOf({ root }), [SWEEP_ARGV])
  assert.equal(recordOf({ record }).pid, stale.pid)
  assert.equal(recordOf({ record }).swept, true, 'the entry ran first')
  assert.ok(stampIsFresh({ root }), 'the sweep left the stale stamp')
})

test('a fresh sweep stamp starts the server with no sweep', () => {
  const root = fixtureTree()
  const record = join(root, RECORD)
  const at = Date.now() - FRESH_STAMP_MINUTES * MINUTE_MS
  writeStamp({ at, root })

  const run = launch({ name: FIXTURE.name, record, root })

  assert.equal(run.status, EXIT_OK, run.stderr)
  assert.equal(run.stderr, '')
  assert.deepEqual(reaperRunsOf({ root }), [], 'the reaper ran')
  assert.equal(recordOf({ record }).pid, run.pid)
  assert.equal(
    readFileSync(stampPathOf({ root }), 'utf8'),
    `${at}\n`,
    'the stamp changed'
  )
})

test('a sweep that fails or outlasts its bound still starts the server, silent on stdout', () => {
  const failing = fixtureTree({ reaper: 'throws' })
  const failingRecord = join(failing, RECORD)

  const failed = launch({
    name: FIXTURE.name,
    record: failingRecord,
    root: failing
  })

  assert.equal(failed.status, EXIT_OK, failed.stderr)
  assert.equal(failed.stdout, '')
  assert.deepEqual(stderrLines({ run: failed }), [
    'mcp-launch: the orphan sweep failed (exit 1); fixture starts without it'
  ])
  assert.equal(recordOf({ record: failingRecord }).pid, failed.pid)
  assert.ok(
    stampIsFresh({ root: failing }),
    'the failed sweep left no stamp'
  )

  const hanging = fixtureTree({ reaper: 'hangs' })
  const hangingRecord = join(hanging, RECORD)
  const startedAt = Date.now()

  const hung = launch({
    name: FIXTURE.name,
    record: hangingRecord,
    root: hanging
  })
  const tookMs = Date.now() - startedAt

  assert.equal(hung.status, EXIT_OK, hung.stderr)
  assert.equal(hung.stdout, '')
  assert.deepEqual(stderrLines({ run: hung }), [
    'mcp-launch: the orphan sweep outlasted its 5 s bound; fixture ' +
      'starts without it'
  ])
  assert.equal(recordOf({ record: hangingRecord }).pid, hung.pid)
  assert.ok(tookMs >= SWEEP_BOUND_MS, `it started after ${tookMs} ms`)
  assert.ok(
    tookMs < SWEEP_BOUND_MS + START_SLACK_MS,
    `it started after ${tookMs} ms`
  )
})

test('two launchers starting together run one sweep', async () => {
  const root = fixtureTree()
  const records = ['first.json', 'second.json'].map((name) =>
    join(root, name)
  )

  const runs = await Promise.all(
    records.map((record) =>
      launchAsync({ record, root, waitMs: REAPER_WAIT_MS })
    )
  )

  runs.forEach((run, at) => {
    assert.equal(run.status, EXIT_OK, run.stderr)
    assert.equal(run.stdout, '')
    assert.equal(run.stderr, '')
    assert.equal(
      recordOf({ record: records[at] }).pid,
      run.pid,
      `launcher ${at} did not import its entry`
    )
  })
  assert.deepEqual(reaperRunsOf({ root }), [SWEEP_ARGV])
  assert.ok(stampIsFresh({ root }), 'the sweep left no fresh stamp')
  assert.equal(existsSync(join(root, TEMP_DIR, SWEEP_LOCK)), false)
})

test('a sweep lock whose holder ended or that outlived its bound is taken over', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-launch-lock-'))
  scratchRoots.push(dir)
  const lock = join(dir, SWEEP_LOCK)
  const stamp = join(dir, SWEEP_STAMP)
  const now = Date.now()
  const calls = []
  const run = async ({ ...call }) => {
    calls.push({ ...call, locked: existsSync(lock) })
    return { code: EXIT_OK, timedOut: false }
  }
  const sweep = ({ holderRunning }) =>
    sweepOrphans({
      clock: () => now,
      dir,
      holderRunning,
      root: REPO_ROOT,
      run
    })
  const reaperCall = {
    args: [join(REPO_ROOT, REAPER_ENTRY), ...SWEEP_ARGV],
    command: process.execPath,
    cwd: REPO_ROOT,
    env: process.env,
    locked: true,
    timeoutMs: SWEEP_BOUND_MS
  }
  // A lock holds its holder's pid, then the time it was taken and a uuid.
  const lockText = ({ pid, takenAt, tag }) => `${pid}\n${takenAt}:${tag}\n`
  const endedRuns = ({ text }) => !text.startsWith(`${ENDED_PID}\n`)

  writeFileSync(
    lock,
    lockText({ pid: ENDED_PID, tag: 'ended', takenAt: now })
  )
  const ended = await sweep({ holderRunning: endedRuns })

  assert.deepEqual(ended, {
    code: EXIT_OK,
    error: undefined,
    outcome: SWEEP_OUTCOME.SWEPT
  })
  assert.deepEqual(calls, [reaperCall])
  assert.equal(existsSync(lock), false, 'the sweep kept its lock')
  assert.equal(readFileSync(stamp, 'utf8'), `${now}\n`)

  rmSync(stamp)
  writeFileSync(
    lock,
    lockText({
      pid: process.pid,
      tag: 'outlived',
      takenAt: now - SWEEP_LOCK_STALE_MS - 1
    })
  )
  const outlived = await sweep({ holderRunning: () => true })

  assert.equal(outlived.outcome, SWEEP_OUTCOME.SWEPT)
  assert.deepEqual(calls, [reaperCall, reaperCall])
  assert.equal(existsSync(lock), false, 'the sweep kept its lock')
  assert.equal(readFileSync(stamp, 'utf8'), `${now}\n`)

  rmSync(stamp)
  const live = lockText({
    pid: process.pid,
    tag: 'live',
    takenAt: now - SWEEP_LOCK_STALE_MS + 1
  })
  writeFileSync(lock, live)
  const held = await sweep({ holderRunning: () => true })

  assert.deepEqual(held, { outcome: SWEEP_OUTCOME.HELD })
  assert.equal(calls.length, 2, 'a live lock inside its bound was taken')
  assert.equal(readFileSync(lock, 'utf8'), live)
  assert.equal(existsSync(stamp), false)

  // The holder check stands for a launcher that ends its sweep while this
  // one takes the lock over: it writes a fresh stamp.
  writeFileSync(
    lock,
    lockText({ pid: ENDED_PID, tag: 'ended', takenAt: now })
  )
  const overtaken = await sweep({
    holderRunning: ({ text }) => {
      writeFileSync(stamp, `${now}\n`)
      return endedRuns({ text })
    }
  })

  assert.deepEqual(overtaken, { outcome: SWEEP_OUTCOME.FRESH })
  assert.equal(calls.length, 2, 'it swept past a fresh stamp')
  assert.equal(existsSync(lock), false, 'the sweep kept its lock')
})
