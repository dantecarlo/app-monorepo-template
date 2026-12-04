#!/usr/bin/env node
// ---------------------------------------------------------------------------
// gate-budget — may one more heavy gate start on this machine now?
//
// The budget is the project's: the `gateBudget` section of
// .agents/harness.config.json, under the working directory or under
// --root <directory>, holds `maxGates`, `freeMemoryGB` and `commands`,
// regular-expression sources that each match the command line of a heavy
// gate (a push, a validation run, an install). The schema gate types them
// and reads no range, so this check refuses a budget out of range itself.
//
// Every process of the machine is read, through the process reaper's
// listing, so a gate of another checkout or session counts. A matching
// process with a matching ancestor that holds it (the reaper's `holds`) is
// one gate with it, so a push counts with the validation it spawns; a match
// whose parent link is lost counts on its own, erring toward over-counting.
//
// Exit 0 allows one more; 1 refuses, also when the budget or the process
// list cannot be read. `pnpm validate` runs the companion, never the check,
// which reads the machine.
//
// Usage:
//   node scripts/gate-budget.mjs [--root <directory>]
// ---------------------------------------------------------------------------

import { existsSync, readFileSync, statSync } from 'node:fs'
import { freemem } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { holds } from './agent-harness/reaper/plan.mjs'
import { listProcesses } from './agent-harness/reaper/platform.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'
import { HARNESS_CONFIG } from './verify-harness-config.mjs'

export const BUDGET_KEY = 'gateBudget'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT_FLAG = '--root'
const NOT_FOUND = -1
const BYTES_PER_GB = 1_073_741_824
const TENTHS = 10
const SHOWN_COMMAND = 120
const LISTING_BOUND_MS = 30_000
const UNICODE = 'u'

const compileError = ({ source }) => {
  try {
    new RegExp(source, UNICODE)
    return null
  } catch (error) {
    return error.message
  }
}

const isPattern = ({ source }) =>
  typeof source === 'string' &&
  compileError({ source }) === null &&
  !new RegExp(source, UNICODE).test('')

// Each field of the budget, and what it is when it is wrong.
const BUDGET_RULES = Object.freeze({
  commands: ({ value }) =>
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((source) => isPattern({ source }))
      ? null
      : `is ${JSON.stringify(value)}; it is a non-empty list of ` +
        'regular-expression sources, none matching an empty line',
  freeMemoryGB: ({ value }) =>
    Number.isFinite(value) && value > 0
      ? null
      : `is ${JSON.stringify(value)}; it is a number above 0`,
  maxGates: ({ value }) =>
    Number.isInteger(value) && value > 0
      ? null
      : `is ${JSON.stringify(value)}; it is a whole number of at least 1`
})

const parsed = ({ text }) => {
  try {
    return { value: JSON.parse(text) }
  } catch (error) {
    return { error: error.message }
  }
}

// The budget of a harness config's text, or the problems that stop it from
// being read, each naming the file.
const budgetOf = ({ configPath, configText }) => {
  const named = (problems) => ({
    fields: null,
    problems: problems.map((problem) => `${configPath}: ${problem}`)
  })
  if (configText === null)
    return named(['the harness config is not there'])
  const { error, value } = parsed({ text: configText })
  if (error !== undefined) return named([`does not parse: ${error}`])
  const budget = value?.[BUDGET_KEY]
  if (budget === undefined) {
    return named([
      `holds no \`${BUDGET_KEY}\`; a project that grants gate turns ` +
        'declares its budget there'
    ])
  }
  if (
    budget === null ||
    typeof budget !== 'object' ||
    Array.isArray(budget)
  ) {
    return named([`\`${BUDGET_KEY}\` is not an object`])
  }
  const problems = Object.entries(BUDGET_RULES).flatMap(
    ([field, rule]) => {
      const setting = `\`${BUDGET_KEY}.${field}\``
      if (!Object.hasOwn(budget, field)) return [`${setting} is missing`]
      const wrong = rule({ value: budget[field] })
      return wrong === null ? [] : [`${setting} ${wrong}`]
    }
  )
  return problems.length > 0
    ? named(problems)
    : { fields: budget, problems }
}

const ancestorsOf = ({ byPid, row, seen }) => {
  const parent = byPid.get(row.ppid)
  if (!holds({ child: row, parent }) || seen.has(parent.pid)) return []
  return [
    parent.pid,
    ...ancestorsOf({
      byPid,
      row: parent,
      seen: new Set([...seen, parent.pid])
    })
  ]
}

// The processes that are each one running heavy gate: every match with no
// matching ancestor that holds it.
export const countGates = ({ commands, processes }) => {
  const patterns = commands.map((source) => new RegExp(source, UNICODE))
  const byPid = new Map(processes.map((row) => [row.pid, row]))
  const matched = processes.filter(({ command }) =>
    patterns.some((pattern) => pattern.test(command))
  )
  const gates = new Set(matched.map(({ pid }) => pid))
  return matched.filter(
    (row) =>
      !ancestorsOf({ byPid, row, seen: new Set([row.pid]) }).some((pid) =>
        gates.has(pid)
      )
  )
}

const gigabytes = ({ bytes }) =>
  Math.floor((bytes / BYTES_PER_GB) * TENTHS) / TENTHS

const budgetWords = ({ fields }) =>
  `a budget of ${fields.maxGates} gate(s) and ${fields.freeMemoryGB} GB`

const judge = ({ availableBytes, fields, listing }) => {
  if (listing.error !== null) {
    return [`the process list cannot be read: ${listing.error}`]
  }
  const running = countGates({
    commands: fields.commands,
    processes: listing.processes
  }).length
  return [
    ...(running < fields.maxGates
      ? []
      : [
          `${running} heavy gate(s) run and the budget allows ` +
            `${fields.maxGates} at once`
        ]),
    ...(availableBytes >= fields.freeMemoryGB * BYTES_PER_GB
      ? []
      : [
          `${gigabytes({ bytes: availableBytes })} GB of memory is ` +
            `available and a new gate needs ${fields.freeMemoryGB} GB`
        ])
  ]
}

// What the verdict covers: the gates counted, the memory read and the budget.
export const describeVerdict = ({
  availableBytes,
  configPath,
  configText,
  listing
}) => {
  const { fields } = budgetOf({ configPath, configText })
  if (fields === null) return `the harness config ${configPath}`
  if (listing.error !== null) {
    return `an unread process list, under ${budgetWords({ fields })}`
  }
  const running = countGates({
    commands: fields.commands,
    processes: listing.processes
  })
  const named = running
    .map(
      ({ command, pid }) => `pid ${pid} ${command.slice(0, SHOWN_COMMAND)}`
    )
    .join('; ')
  return (
    `${running.length} heavy gate(s) running on this machine` +
    `${named === '' ? '' : ` (${named})`}, ` +
    `${gigabytes({ bytes: availableBytes })} GB of memory available, ` +
    `${budgetWords({ fields })} in ${configPath}; a turn granted whose gate ` +
    'has not started is not counted'
  )
}

export const gate = defineGate({
  claims:
    'one more heavy gate may start now: fewer heavy gates run on this ' +
    'machine than the budget allows, and the available physical memory ' +
    'reaches its minimum.',
  id: 'gate-budget',
  notCovered:
    'a turn granted whose gate has not started, which no process shows; a ' +
    'heavy command no pattern of the budget matches, or whose command line ' +
    'the listing cannot read; a gate on another machine; a validation that ' +
    'a push started with no parent link back to it, which counts as a gate ' +
    'of its own; whether a session asked for a turn at all; and, on macOS, ' +
    'memory the system could reclaim.',
  run: ({ availableBytes, configPath, configText, listing }) => {
    const { fields, problems } = budgetOf({ configPath, configText })
    return fields === null
      ? problems
      : judge({ availableBytes, fields, listing })
  }
})

// A listing that fails is carried as its error: it is never no gates.
export const readListing = async ({ list }) => {
  try {
    return { error: null, processes: await list() }
  } catch (error) {
    return { error: error.message, processes: [] }
  }
}

const readRoot = () => {
  const index = process.argv.indexOf(ROOT_FLAG)
  return index === NOT_FOUND
    ? process.cwd()
    : resolve(process.argv[index + 1] ?? '')
}

const readOptional = ({ path }) =>
  existsSync(path) && statSync(path).isFile()
    ? readFileSync(path, 'utf8')
    : null

const main = async () => {
  const config = {
    configPath: HARNESS_CONFIG,
    configText: readOptional({ path: join(readRoot(), HARNESS_CONFIG) })
  }
  const context =
    budgetOf(config).fields === null
      ? {
          ...config,
          availableBytes: 0,
          listing: { error: null, processes: [] }
        }
      : {
          ...config,
          availableBytes: freemem(),
          listing: await readListing({
            list: () =>
              listProcesses({
                platform: process.platform,
                timeoutMs: LISTING_BOUND_MS
              })
          })
        }
  reportGate({ context, denominator: describeVerdict(context), gate })
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(HERE, 'gate-budget.mjs')
) {
  await main()
}
