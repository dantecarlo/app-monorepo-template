#!/usr/bin/env node
// ---------------------------------------------------------------------------
// mcp-launch — the one command every catalog MCP server runs, as .mcp.json
// gives it: `node scripts/mcp/launch.mjs <name>` (decision 61).
//
// It reads <name>'s entry of .agents/contracts/mcp-servers.json in the
// checkout that holds this file, and ATL_MCP_AREA, a comma list of areas
// (`web`, `mobile`, `web,mobile`, `none`), which a Claude Desktop
// environment sets for every session opened from it:
//   - unset or empty, every server starts, as before areas existed;
//   - a list that does not name the server's area exits 0 at once, starting
//     nothing, and writes one line to stderr naming the server, its area and
//     the list: a client marks that server failed once and goes on, and
//     nothing retries it;
//   - a list that names it sets process.argv to [node, <absolute entry>,
//     ...serverArgs, ...the arguments .mcp.json gives after the name] and
//     imports node_modules/<package>/<entry> in this same process, never
//     spawning another, so a server is still one process. The arguments
//     after the name are what a project adds, as expo-mcp's
//     `--dev-server-url ${EXPO_DEV_SERVER_URL:-http://localhost:8081}`,
//     which .mcp.json expands before the launcher runs.
// A word of ATL_MCP_AREA that is neither web, mobile nor none is named on
// stderr with the valid ones, and the gate decides as it would without it.
// A name the catalog does not hold, or an entry that is not installed,
// exits 1 and names the server and the command to run.
//
// Before it imports an entry, it sweeps orphans (MCP-15): it runs the
// reaper's command, `process.execPath scripts/agent-harness/reaper/reap.mjs
// --kill --quiet`, through runBounded with a 5 s bound, its stdout and
// stderr captured and dropped, so a client that runs no SessionStart hook
// sweeps too. It sweeps at most once every 10 minutes per machine and one
// launcher at a time: a stamp file under os.tmpdir() holding the time the
// last sweep ended, younger than 10 minutes, means no sweep; a lock file
// beside it, taken through the reaper's takeLock, held by another launcher
// means this one starts its server with no sweep. A lock whose holder's pid
// has ended, or taken more than the bound plus a 5 s margin ago, is taken
// over. The stamp is written when a sweep ends, whatever its exit, and the
// lock is released. A sweep that fails, outlasts its bound or throws writes
// one stderr line and the server starts as it would without it; stdout is
// the server's MCP channel, and the sweep never writes to it. A server the
// launcher does not start sweeps nothing. The lock and the bounded runner
// import `@app/tooling`, so they are imported only when a sweep runs: the
// launcher loads in a tree with no install, and still names `pnpm install`.
//
// Not covered: a server whose entry starts only when it is the main module
// (`import.meta.main`, `require.main === module`) is imported and does not
// start; no catalog server's entry was checked for that, since the template
// installs none.
//
// Usage (a client runs it, from .mcp.json):
//   node scripts/mcp/launch.mjs <name> [server args...]
// ---------------------------------------------------------------------------

import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { SESSION_ARGV } from '../agent-harness/reaper/session-start.mjs'
import {
  AREAS,
  entryFileOf,
  MCP_CATALOG_PATH,
  parseCatalog
} from '../mcp-docs.detect.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const LABEL = 'mcp-launch'
export const AREA_VARIABLE = 'ATL_MCP_AREA'
// The owner, 2026-11-25 (translated from Spanish): "Change to pnpm i".
export const INSTALL_COMMAND = 'pnpm install'
const CHECK_COMMAND = 'pnpm verify:mcp-docs'
const AREA_SEPARATOR = ','
// The word that starts no catalog server, besides the areas themselves.
const NO_AREA = 'none'
const KNOWN_AREAS = [...AREAS, NO_AREA]
const EXIT_HELD = 0
const EXIT_FAILED = 1
// process.argv: the node binary, this file, then the server's name.
const NAME_AT = 2
const REAPER_ENTRY = 'scripts/agent-harness/reaper/reap.mjs'
export const SWEEP_STAMP = 'atl-mcp-launch-sweep.stamp'
export const SWEEP_LOCK = 'atl-mcp-launch-sweep.lock'
export const SWEEP_BOUND_MS = 5000
const SWEEP_LOCK_MARGIN_MS = 5000
export const SWEEP_LOCK_STALE_MS = SWEEP_BOUND_MS + SWEEP_LOCK_MARGIN_MS
const SWEEP_EVERY_MS = 600_000
const MS_PER_SECOND = 1000
const EXIT_SWEPT = 0
// A sweep lock holds its holder's pid on the first line (takeLock's own),
// then its token: the time the lock was taken and a uuid.
const TAKEN_AT = /^\d+\n(\d+):/u

export const SWEEP_OUTCOME = Object.freeze({
  FAILED: 'failed',
  FRESH: 'fresh',
  HELD: 'held',
  SWEPT: 'swept',
  TIMED_OUT: 'timed-out'
})

const areasOf = ({ value }) =>
  (value ?? '')
    .split(AREA_SEPARATOR)
    .map((area) => area.trim().toLowerCase())
    .filter((area) => area !== '')

/**
 * Whether a server of `area` starts under ATL_MCP_AREA = `value`: always
 * when the list is unset or empty, else only when it names `area`.
 */
export const startsIn = ({ area, value }) => {
  const areas = areasOf({ value })
  return areas.length === 0 || areas.includes(area)
}

/** The words of ATL_MCP_AREA = `value` that name no area, lower-cased. */
export const unknownAreasOf = ({ value }) =>
  areasOf({ value }).filter((area) => !KNOWN_AREAS.includes(area))

const knownAreasLine = () =>
  `${KNOWN_AREAS.slice(0, -1).join(', ')} and ${KNOWN_AREAS.at(-1)}`

/** The absolute path of a catalog server's entry file under `root`. */
export const entryPathOf = ({ root, server }) =>
  resolve(
    root,
    entryFileOf({ entry: server.entry, packageName: server.packageName })
  )

const readText = ({ path }) => {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

// Whether the stamp at `path` holds a time less than 10 minutes before
// `clock()`; a stamp missing or unreadable is not fresh.
const stampIsFresh = ({ clock, path }) => {
  const at = Number(readText({ path })?.trim() || Number.NaN)
  return Number.isFinite(at) && clock() - at < SWEEP_EVERY_MS
}

// Reads a sweep lock as ended when it was taken more than the bound plus
// its margin before `clock()`, else as `holderRunning` reads it.
const sweepHolderRuns =
  ({ clock, holderRunning }) =>
  ({ text }) => {
    const takenAt = TAKEN_AT.exec(text)?.[1]
    const outlived =
      takenAt !== undefined &&
      clock() - Number(takenAt) > SWEEP_LOCK_STALE_MS
    return !outlived && holderRunning({ text })
  }

const outcomeOf = ({ result }) => {
  if (result.timedOut) return SWEEP_OUTCOME.TIMED_OUT
  return result.code === EXIT_SWEPT
    ? SWEEP_OUTCOME.SWEPT
    : SWEEP_OUTCOME.FAILED
}

// The reaper's bounded runner, imported here: it needs an installed tree.
const runInstalled = async (call) => {
  const { runBounded } =
    await import('../agent-harness/reaper/bounded-child.mjs')
  return runBounded(call)
}

/**
 * Runs the reaper of `root` with `--kill --quiet`, bounded, unless the stamp
 * under `dir` is fresh or another launcher holds the sweep lock. Resolves a
 * SWEEP_OUTCOME, with the reaper's `code` and `error` once it ran. `clock`,
 * `dir`, `holderRunning` (whether the holder a lock's text names runs, the
 * reaper lock's own check by default) and `run` (the bounded runner) are
 * injected by tests.
 */
export const sweepOrphans = async ({
  clock = Date.now,
  dir = tmpdir(),
  holderRunning,
  root = ROOT,
  run = runInstalled
} = {}) => {
  const stamp = join(dir, SWEEP_STAMP)
  if (stampIsFresh({ clock, path: stamp })) {
    return { outcome: SWEEP_OUTCOME.FRESH }
  }
  // The lock imports `@app/tooling`: it needs an installed tree.
  const { holderRuns, takeLock } =
    await import('../agent-harness/reaper/lock.mjs')
  const lock = takeLock({
    holderRunning: sweepHolderRuns({
      clock,
      holderRunning: holderRunning ?? holderRuns
    }),
    now: clock,
    path: join(dir, SWEEP_LOCK),
    token: () => `${clock()}:${randomUUID()}`
  })
  if (lock === null) return { outcome: SWEEP_OUTCOME.HELD }
  try {
    // A launcher that ended its sweep between the first read and the lock
    // has left a fresh stamp.
    if (stampIsFresh({ clock, path: stamp })) {
      return { outcome: SWEEP_OUTCOME.FRESH }
    }
    const result = await run({
      args: [join(root, REAPER_ENTRY), ...SESSION_ARGV],
      command: process.execPath,
      cwd: root,
      env: process.env,
      timeoutMs: SWEEP_BOUND_MS
    })
    writeFileSync(stamp, `${clock()}\n`)
    return {
      code: result.code,
      error: result.error,
      outcome: outcomeOf({ result })
    }
  } finally {
    lock.release()
  }
}

// The one stderr line a sweep that did not end well owes, or null.
const sweepLineOf = ({ code, error, name, outcome }) => {
  const tail = `; ${name} starts without it`
  if (outcome === SWEEP_OUTCOME.TIMED_OUT) {
    return (
      `${LABEL}: the orphan sweep outlasted its ` +
      `${SWEEP_BOUND_MS / MS_PER_SECOND} s bound${tail}`
    )
  }
  if (outcome !== SWEEP_OUTCOME.FAILED) return null
  const why = error === undefined ? `exit ${code}` : String(error.message)
  return `${LABEL}: the orphan sweep failed (${why})${tail}`
}

// Sweeps orphans before `name` starts; a sweep that throws is one line.
const sweepBefore = async ({ name, root, stderr, sweep }) => {
  try {
    const line = sweepLineOf({ name, ...(await sweep({ root })) })
    if (line !== null) stderr(line)
  } catch (error) {
    stderr(
      `${LABEL}: the orphan sweep failed ` +
        `(${String(error?.message ?? error)}); ${name} starts without it`
    )
  }
}

/**
 * Starts the catalog server `name` of `root` in this process, with `extra`
 * after its catalog serverArgs, or says why not. Resolves the exit code of
 * a server it did not start, or undefined once the server's entry is
 * imported, which then owns the process.
 */
export const launch = async ({
  env = process.env,
  extra = [],
  name,
  root = ROOT,
  stderr = (line) => process.stderr.write(`${line}\n`),
  sweep = sweepOrphans
}) => {
  const { servers } = parseCatalog({
    text: readText({ path: resolve(root, MCP_CATALOG_PATH) })
  })
  const server = servers.find((one) => one.name === name)
  if (server === undefined) {
    stderr(
      `${LABEL}: ${name ?? 'no name'} is not a server of ` +
        `${MCP_CATALOG_PATH}; run \`${CHECK_COMMAND}\` to see why`
    )
    return EXIT_FAILED
  }
  const value = env[AREA_VARIABLE]
  const unknown = unknownAreasOf({ value })
  if (unknown.length > 0) {
    stderr(
      `${LABEL}: ${AREA_VARIABLE} names the unknown area(s) ` +
        `${unknown.join(', ')}; the areas are ${knownAreasLine()}`
    )
  }
  if (!startsIn({ area: server.area, value })) {
    stderr(
      `${LABEL}: ${server.name} not started: its area is ${server.area}, ` +
        `and ${AREA_VARIABLE} is ${value}`
    )
    return EXIT_HELD
  }
  const entry = entryPathOf({ root, server })
  if (!existsSync(entry)) {
    stderr(
      `${LABEL}: ${server.name} cannot start: ` +
        `${entryFileOf({ entry: server.entry, packageName: server.packageName })} ` +
        `is not installed; run \`${INSTALL_COMMAND}\``
    )
    return EXIT_FAILED
  }
  await sweepBefore({ name: server.name, root, stderr, sweep })
  process.argv = [process.execPath, entry, ...server.serverArgs, ...extra]
  await import(pathToFileURL(entry).href)
  return undefined
}

if (import.meta.main) {
  const code = await launch({
    extra: process.argv.slice(NAME_AT + 1),
    name: process.argv[NAME_AT]
  })
  if (code !== undefined) process.exitCode = code
}
