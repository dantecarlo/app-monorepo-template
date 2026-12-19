// ---------------------------------------------------------------------------
// platform — the reaper's thin adapter: it lists the processes and ends the
// trees the core (plan.mjs) decided on. Every command runs through
// `runBounded`, its spawn injected by tests.
//
// Windows lists with `Get-CimInstance Win32_Process` through powershell, as
// JSON, and ends a tree with `taskkill /PID <pid> /T /F`. When an older
// process outside the tree names one of its pids as its parent (it was
// started by an earlier holder of that pid), the tree is ended pid by pid,
// `taskkill /F /PID <a> /PID <b>…` with no `/T`, so the platform's own tree
// walk cannot reach that stranger. POSIX lists with `ps` under the C
// locale and TZ=UTC, so each absolute `lstart` is a UTC time: the same in
// every listing and never repeated when a clock falls back, it gives a
// process its age, its order against its parent and its identity. A tree
// ends with SIGTERM to each of its pids, then, after 2 s, a second listing
// and SIGKILL only to each pid still listed with the start time the plan
// read, never to a pid a newer process took; one wait and one listing serve
// every tree. When that
// listing fails, returns no process or the bound has run out, it sends no
// SIGKILL and reports each tree as not ended.
// ---------------------------------------------------------------------------

import { basename } from 'node:path'

import { runBounded } from './bounded-child.mjs'
import {
  BYTES_PER_KB,
  DOTNET_DATE,
  KILL_WAIT_MS,
  LISTING,
  LSTART,
  MONTHS,
  NO_SUCH_PROCESS,
  POSIX_ENV,
  PS_LINE,
  TASKKILL_NOT_FOUND,
  WINDOWS
} from './platform.constant.mjs'

const startOf = ({ value }) => {
  if (typeof value !== 'string') return null
  const dotnet = DOTNET_DATE.exec(value)
  if (dotnet) return Number(dotnet[1])
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? null : parsed
}

const parseWindows = ({ text }) => {
  if (text.trim() === '') return []
  const parsed = JSON.parse(text)
  return (Array.isArray(parsed) ? parsed : [parsed]).map((row) => ({
    bytes: Number(row.WorkingSetSize) || 0,
    command: typeof row.CommandLine === 'string' ? row.CommandLine : '',
    name: String(row.Name ?? ''),
    pid: Number(row.ProcessId),
    ppid: Number(row.ParentProcessId),
    startMs: startOf({ value: row.CreationDate })
  }))
}

// The epoch milliseconds of an lstart `ps` printed under TZ=UTC, or null
// when it is not one.
const lstartMs = ({ lstart }) => {
  const match = LSTART.exec(lstart)
  if (!match) return null
  const [, month, day, hours, minutes, seconds, year] = match
  const monthIndex = MONTHS.indexOf(month)
  if (monthIndex < 0) return null
  return Date.UTC(
    Number(year),
    monthIndex,
    Number(day),
    Number(hours),
    Number(minutes),
    Number(seconds)
  )
}

const parsePosix = ({ text }) =>
  text
    .split('\n')
    .map((line) => PS_LINE.exec(line))
    .filter(Boolean)
    .map(([, pid, ppid, lstart, rss, args]) => ({
      bytes: Number(rss) * BYTES_PER_KB,
      command: args.trim(),
      name: basename(args.trim().split(/\s+/u)[0] ?? ''),
      pid: Number(pid),
      ppid: Number(ppid),
      startMs: lstartMs({ lstart })
    }))

const failureOf = ({ command, run }) =>
  `${command} exited ${run.code}: ${run.stderr.trim() || 'no output'}`

/**
 * Every process of the machine, as plan.mjs reads them. A listing that
 * outlasts `timeoutMs` throws with `timedOut`; one that fails or prints
 * what it cannot read throws, naming the command.
 */
export const listProcesses = async ({ platform, spawn, timeoutMs }) => {
  const windows = platform === WINDOWS
  const { args, command } = windows ? LISTING.windows : LISTING.posix
  const env = windows ? undefined : { ...process.env, ...POSIX_ENV }
  const run = await runBounded({ args, command, env, spawn, timeoutMs })
  if (run.timedOut) {
    throw Object.assign(new Error(`${command} outlasted its bound`), {
      timedOut: true
    })
  }
  if (run.error) throw new Error(`${command} did not start: ${run.error.message}`)
  if (run.code !== 0) throw new Error(failureOf({ command, run }))
  try {
    return windows
      ? parseWindows({ text: run.stdout })
      : parsePosix({ text: run.stdout })
  } catch (error) {
    throw new Error(`${command} printed a listing that does not parse: ${error.message}`)
  }
}

const taskkillArgs = ({ candidate }) =>
  candidate.strayChild
    ? ['/F', ...candidate.pids.flatMap((pid) => ['/PID', String(pid)])]
    : ['/PID', String(candidate.pid), '/T', '/F']

const endTreeOnWindows = async ({ candidate, spawn, timeoutMs }) => {
  const run = await runBounded({
    args: taskkillArgs({ candidate }),
    command: 'taskkill',
    spawn,
    timeoutMs
  })
  const ended =
    !run.timedOut &&
    !run.error &&
    (run.code === 0 || run.code === TASKKILL_NOT_FOUND)
  return ended
    ? { ended: true, pid: candidate.pid }
    : {
        detail: run.timedOut
          ? 'taskkill outlasted the bound'
          : run.error?.message ?? failureOf({ command: 'taskkill', run }),
        ended: false,
        pid: candidate.pid
      }
}

// One tree at a time, and none once the bound has run out.
const endOnWindows = async ({ candidates, remainingMs, spawn }) => {
  const [candidate, ...rest] = candidates
  if (candidate === undefined) return []
  const timeoutMs = remainingMs()
  if (timeoutMs <= 0) return []
  const result = await endTreeOnWindows({ candidate, spawn, timeoutMs })
  return [
    result,
    ...(await endOnWindows({ candidates: rest, remainingMs, spawn }))
  ]
}

// Sends `name` to `pid`: true when it was delivered, false when the
// process is gone; any other refusal throws.
const send = ({ name, pid, signal }) => {
  try {
    signal(pid, name)
    return true
  } catch (error) {
    if (error.code === NO_SUCH_PROCESS) return false
    throw error
  }
}

// The start time of every pid listed again before the SIGKILL, or the
// problem that kept the listing from being read: one that parses to no
// process would read every pid as gone.
const relisted = async ({ platform, remainingMs, spawn }) => {
  const timeoutMs = remainingMs()
  if (timeoutMs <= 0) {
    return { problem: 'the bound ran out before it could list the processes again' }
  }
  try {
    const processes = await listProcesses({ platform, spawn, timeoutMs })
    if (processes.length === 0) {
      return { problem: 'the second listing returned no process' }
    }
    return {
      starts: new Map(processes.map(({ pid, startMs }) => [pid, startMs]))
    }
  } catch (error) {
    return { problem: `listing the processes again failed: ${error.message}` }
  }
}

// Whether `pid` is still listed with the start time the plan read: a pid a
// newer process took is not.
const stillHeld = ({ candidate, listed, pid }) => {
  const planned = candidate.starts?.get(pid)
  return (
    typeof planned === 'number' && listed.has(pid) && listed.get(pid) === planned
  )
}

const endOnPosix = async ({
  candidates,
  platform,
  remainingMs,
  signal,
  sleep,
  spawn
}) => {
  const failures = new Map()
  const attempt = ({ candidate, name, pid }) => {
    try {
      return send({ name, pid, signal })
    } catch (error) {
      failures.set(candidate.pid, `${name} to pid ${pid}: ${error.message}`)
      return false
    }
  }
  candidates.forEach((candidate) =>
    candidate.pids.forEach((pid) =>
      attempt({ candidate, name: 'SIGTERM', pid })
    )
  )
  await sleep({ ms: Math.max(0, Math.min(KILL_WAIT_MS, remainingMs())) })
  const check = await relisted({ platform, remainingMs, spawn })
  candidates.forEach((candidate) => {
    if (check.problem) {
      if (!failures.has(candidate.pid)) {
        failures.set(
          candidate.pid,
          `sent SIGTERM, but ${check.problem}, so it sent no SIGKILL`
        )
      }
      return
    }
    candidate.pids
      .filter((pid) => stillHeld({ candidate, listed: check.starts, pid }))
      .forEach((pid) => attempt({ candidate, name: 'SIGKILL', pid }))
  })
  return candidates.map(({ pid }) =>
    failures.has(pid)
      ? { detail: failures.get(pid), ended: false, pid }
      : { ended: true, pid }
  )
}

const defaultSleep = ({ ms }) => new Promise((done) => setTimeout(done, ms))

/**
 * Ends each candidate tree, in order, while `remainingMs()` is positive;
 * a tree the bound did not reach is left out of the results. A candidate
 * names its `pids` and, in `starts`, the start time the plan read for
 * each; on POSIX only a pid still listed with that start time gets the
 * SIGKILL.
 * Each result is { ended, pid } with the reason in `detail` when it was not
 * ended.
 */
export const endTrees = ({
  candidates,
  platform,
  remainingMs,
  signal = process.kill.bind(process),
  sleep = defaultSleep,
  spawn
}) =>
  platform === WINDOWS
    ? endOnWindows({ candidates, remainingMs, spawn })
    : endOnPosix({ candidates, platform, remainingMs, signal, sleep, spawn })
