#!/usr/bin/env node
// ---------------------------------------------------------------------------
// mcp-measure — a report of this machine's MCP-server processes and agent
// sessions: `pnpm mcp:measure` (MCP-16). It changes nothing.
//
// It lists every process through the reaper's lister (`listProcesses` of
// scripts/agent-harness/reaper/platform.mjs: Get-CimInstance Win32_Process
// on Windows, ps on POSIX) and reads each command line with the reaper's
// `entryOf`, so a quoted Windows path and a POSIX path read alike. A node
// process is an MCP server when its script is
//   - scripts/mcp/launch.mjs, grouped `launch:<the name after it>`; or
//   - a file under node_modules/<package>/ of a catalog server's package
//     (.agents/contracts/mcp-servers.json), grouped `direct:<package>`; a
//     package with serverArgs counts only when its arguments start with
//     them (shadcn's `mcp`).
// It prints, on stdout, the lister that ran and the number of processes,
// one line `<group> <count> <MB>` per group sorted by group, `total <count>
// <MB>`, and `sessions <n> claude=<n> codex=<n> opencode=<n>`. MB is the
// memory the lister reports (the working set on Windows, the resident set on
// POSIX) in MiB with one decimal. A session is a process named claude, codex
// or opencode, `.exe` or not, in any case, that is no Electron process: one
// with a `--type=` argument, or the parent of one (a desktop app's window).
// It exits 0 with the report; a list that cannot be read, or that holds no
// process, exits 1 with one stderr line and no report. A catalog it cannot
// read is one stderr line, and launcher servers are still counted.
//
// Not covered: a session that runs as node (an npm install of Claude Code)
// is not counted as one, and a headless run (`codex exec`, `claude -p`) is;
// memory shared between processes is counted in each; Windows trims the
// working set of an idle process, so a server that sleeps reads near 0 MB;
// a server outside the catalog, such as a user's own shared copy of a
// documentation server, is not counted.
//
// Usage:
//   node scripts/mcp/measure.mjs
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { entryOf } from '../agent-harness/reaper/plan.mjs'
import { listProcesses } from '../agent-harness/reaper/platform.mjs'
import { MCP_CATALOG_PATH, parseCatalog } from '../mcp-docs.detect.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const LABEL = 'mcp-measure'
const WINDOWS = 'win32'
const LISTERS = Object.freeze({
  posix: 'POSIX (ps)',
  windows: 'Windows (Get-CimInstance Win32_Process)'
})
const LISTING_BOUND_MS = 20_000
const EXIT_REPORTED = 0
const EXIT_UNREADABLE = 1
const BYTES_PER_KIB = 1024
const BYTES_PER_MIB = BYTES_PER_KIB * BYTES_PER_KIB
const MB_DECIMALS = 1
export const SESSION_NAMES = Object.freeze(['claude', 'codex', 'opencode'])
const LAUNCHER_SCRIPT = /(?:^|\/)scripts\/mcp\/launch\.mjs$/iu
const NODE_EXE = /(?:^|\/)node(?:js)?(?:\.exe)?$/iu
const EXE_SUFFIX = /\.exe$/iu
const ELECTRON_TYPE = /(?:^|\s)--type=/u
const LAUNCH_PREFIX = 'launch:'
const DIRECT_PREFIX = 'direct:'

const wordsOf = ({ text }) =>
  text.split(/\s+/u).filter((word) => word !== '')

/**
 * The packages a catalog MCP server runs from, each `{ packageName,
 * serverArgs }`; `problems` names what the catalog text could not give.
 */
export const mcpPackagesOf = ({ catalogText }) => {
  const { problems, servers } = parseCatalog({ text: catalogText })
  return {
    packages: servers.map(({ packageName, serverArgs }) => ({
      packageName,
      serverArgs: serverArgs ?? []
    })),
    problems
  }
}

const startsWithAll = ({ prefix, words }) =>
  prefix.every((word, at) => words[at] === word)

/** The group of an MCP-server process (`launch:<name>`, `direct:<package>`), or null. */
export const groupOf = ({ packages, process }) => {
  const entry = entryOf({ process })
  if (!NODE_EXE.test(entry.exe) || entry.script === null) return null
  const words = wordsOf({ text: entry.args })
  if (LAUNCHER_SCRIPT.test(entry.script)) {
    return words[0] === undefined ? null : `${LAUNCH_PREFIX}${words[0]}`
  }
  const script = entry.script.toLowerCase()
  const found = packages.find(
    ({ packageName, serverArgs }) =>
      script.includes(`node_modules/${packageName.toLowerCase()}/`) &&
      startsWithAll({ prefix: serverArgs, words })
  )
  return found === undefined
    ? null
    : `${DIRECT_PREFIX}${found.packageName}`
}

/** Each MCP-server group's process count and bytes, sorted by group, and their total. */
export const measure = ({ packages, processes }) => {
  const byGroup = new Map()
  processes.forEach((process) => {
    const group = groupOf({ packages, process })
    if (group === null) return
    const seen = byGroup.get(group) ?? { bytes: 0, count: 0, group }
    byGroup.set(group, {
      bytes: seen.bytes + process.bytes,
      count: seen.count + 1,
      group
    })
  })
  const groups = [...byGroup.values()].sort((a, b) =>
    a.group.localeCompare(b.group)
  )
  return {
    groups,
    total: groups.reduce(
      (sum, one) => ({
        bytes: sum.bytes + one.bytes,
        count: sum.count + one.count
      }),
      { bytes: 0, count: 0 }
    )
  }
}

const sessionNameOf = ({ process }) => {
  const name = process.name.replace(EXE_SUFFIX, '').toLowerCase()
  return SESSION_NAMES.includes(name) ? name : null
}

/** The number of claude, codex and opencode processes that are no Electron process. */
export const sessionsOf = ({ processes }) => {
  const electronParents = new Set(
    processes
      .filter((process) => ELECTRON_TYPE.test(process.command))
      .map((process) => process.ppid)
  )
  const counts = Object.fromEntries(SESSION_NAMES.map((name) => [name, 0]))
  processes
    .filter(
      (process) =>
        !ELECTRON_TYPE.test(process.command) &&
        !electronParents.has(process.pid)
    )
    .forEach((process) => {
      const name = sessionNameOf({ process })
      if (name !== null) counts[name] += 1
    })
  return counts
}

const mbOf = ({ bytes }) => (bytes / BYTES_PER_MIB).toFixed(MB_DECIMALS)

const reportLines = ({ groups, platform, processes, sessions, total }) => {
  const lister = platform === WINDOWS ? LISTERS.windows : LISTERS.posix
  const sessionCount = SESSION_NAMES.reduce(
    (sum, name) => sum + sessions[name],
    0
  )
  return [
    `${LABEL}: listed by ${lister}, ${processes.length} processes`,
    ...groups.map(
      ({ bytes, count, group }) => `${group} ${count} ${mbOf({ bytes })}`
    ),
    `total ${total.count} ${mbOf({ bytes: total.bytes })}`,
    [
      `sessions ${sessionCount}`,
      ...SESSION_NAMES.map((name) => `${name}=${sessions[name]}`)
    ].join(' ')
  ]
}

const listedOrProblem = async ({ list }) => {
  try {
    const processes = await list()
    return processes.length === 0
      ? { problem: 'the listing returned no process' }
      : { processes }
  } catch (error) {
    return { problem: String(error?.message ?? error) }
  }
}

/**
 * The report over `list()` (the process table) and `catalogText` (the
 * catalog's text, or null): `{ code, errors, lines }`, the stdout lines in
 * `lines` and the stderr lines in `errors`.
 */
export const runMeasure = async ({ catalogText, list, platform }) => {
  const { problem, processes } = await listedOrProblem({ list })
  if (problem !== undefined) {
    return {
      code: EXIT_UNREADABLE,
      errors: [`${LABEL}: cannot read the process list: ${problem}`],
      lines: []
    }
  }
  const { packages, problems } = mcpPackagesOf({ catalogText })
  const { groups, total } = measure({ packages, processes })
  return {
    code: EXIT_REPORTED,
    errors: problems.map((one) => `${LABEL}: ${one}`),
    lines: reportLines({
      groups,
      platform,
      processes,
      sessions: sessionsOf({ processes }),
      total
    })
  }
}

const readText = ({ path }) => {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

if (import.meta.main) {
  const run = await runMeasure({
    catalogText: readText({ path: resolve(ROOT, MCP_CATALOG_PATH) }),
    list: () =>
      listProcesses({
        platform: process.platform,
        timeoutMs: LISTING_BOUND_MS
      }),
    platform: process.platform
  })
  run.lines.forEach((line) => process.stdout.write(`${line}\n`))
  run.errors.forEach((line) => process.stderr.write(`${line}\n`))
  process.exitCode = run.code
}
