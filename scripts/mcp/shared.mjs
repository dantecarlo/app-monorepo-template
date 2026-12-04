#!/usr/bin/env node
// ---------------------------------------------------------------------------
// The shared list of the MCP catalog (.agents/contracts/mcp-servers.json):
// the servers a machine's proxy serves once for every session, each an npm
// pin and nothing else (name, package, version, entry). `parseSharedPins`
// reads and judges the list for `pnpm mcp:docs` and `pnpm verify:mcp-docs`,
// which list each pin as a block row of the capability `shared`.
//
// No address is ever committed: an entry with a field beyond the four is
// refused, and the origin a client reaches the proxy at lives in the
// user-level variable ATL_MCP_SHARED_ORIGIN.
//
// Run as `pnpm mcp:shared`, it prints the user-level entries Claude Code,
// Codex and OpenCode need to reach each pin at
// `<ATL_MCP_SHARED_ORIGIN>/servers/<name>/mcp`, the path mcp-proxy gives a
// named server, and writes nothing: the person pastes them. It exits 1, with
// no entry printed, when the catalog cannot be read, its shared list is
// refused, or the variable is unset or not an http or https origin.
//
// See docs/mcp.md § "Optional: one shared copy of the documentation servers".
//
// Usage:
//   node scripts/mcp/shared.mjs [--root <dir>]
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

import {
  ENTRY_FILE,
  entryFileOf,
  EXACT_VERSION,
  isInsidePackage,
  MCP_CATALOG_PATH,
  MCP_CONFIG_PATH,
  NPM_NAME,
  parseCatalog,
  parseMcpConfig
} from '../mcp-docs.detect.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const LABEL = 'mcp-shared'
const EXIT_PRINTED = 0
const EXIT_FAILED = 1
const JSON_INDENT = 2
const ORIGIN_EXAMPLE = 'http://127.0.0.1:3710'
const WEB_PROTOCOLS = Object.freeze(['http:', 'https:'])
const ROOT_PATH = '/'
// Where each client keeps its user-level MCP servers, and the type of an
// entry reached over HTTP.
const CLAUDE_HEADING =
  'Claude Code: the "mcpServers" object of ~/.claude.json'
const CLAUDE_TYPE = 'http'
const CODEX_HEADING = 'Codex: ~/.codex/config.toml'
const OPENCODE_HEADING =
  'OpenCode: the "mcp" object of ~/.config/opencode/opencode.json'
const OPENCODE_TYPE = 'remote'

export const SHARED_CAPABILITY = 'shared'
export const SHARED_ORIGIN_VARIABLE = 'ATL_MCP_SHARED_ORIGIN'
const SHARED_FIELDS = Object.freeze([
  'name',
  'package',
  'version',
  'entry'
])
// Lower-case words joined by hyphens: a URL path segment and a TOML bare key
// as it stands.
const SHARED_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

const isText = (value) => typeof value === 'string' && value.trim() !== ''

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

// The catalog's parsed value, or null when it is missing or not JSON, which
// parseCatalog already names.
const catalogValueOf = ({ text }) => {
  if (text === null) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const shapeProblem = ({ entry, label }) => {
  const extra = Object.keys(entry).filter(
    (field) => !SHARED_FIELDS.includes(field)
  )
  if (extra.length > 0)
    return (
      `${label} has the field ${extra.join(', ')}; a shared pin is an npm pin ` +
      `and nothing else (${SHARED_FIELDS.join(', ')}): the origin a client ` +
      `reaches it at is the user-level ${SHARED_ORIGIN_VARIABLE}, never committed`
    )
  const missing = SHARED_FIELDS.filter((field) => !isText(entry[field]))
  return missing.length > 0
    ? `${label} has no ${missing.join(', ')}`
    : null
}

const valueProblem = ({ entry, label }) => {
  if (!SHARED_NAME.test(entry.name))
    return `${label} names itself ${entry.name}, which is not lower-case words joined by hyphens`
  if (!NPM_NAME.test(entry.package))
    return `${label} names ${entry.package}, which is not an npm package name`
  if (!EXACT_VERSION.test(entry.version))
    return (
      `${label} pins ${entry.version}, which is not an exact version: a ` +
      'catalog version is one release, such as 1.2.3, never a range, ' +
      '`latest` or a tag'
    )
  if (!isInsidePackage(entry.entry))
    return `${label} names the entry ${entry.entry}, which is not a relative path inside its package`
  if (!ENTRY_FILE.test(entry.entry))
    return `${label} names the entry ${entry.entry}, which is not a .js, .mjs or .cjs file`
  return null
}

// Why one shared entry is no pin, or null.
const entryProblem = ({ entry, index }) => {
  if (!isObject(entry))
    return `${MCP_CATALOG_PATH}: shared entry ${index} is not an object`
  const label = `${MCP_CATALOG_PATH}: the shared pin ${
    isText(entry.name) ? entry.name : `entry ${index}`
  }`
  return shapeProblem({ entry, label }) ?? valueProblem({ entry, label })
}

// Why a valid pin clashes with a catalog server or an earlier pin, or null:
// a name or a package is used once, so no server is pinned twice. `seen`
// maps each earlier pin's package to its name.
const clashProblem = ({ entry, seen, servers }) => {
  const label = `${MCP_CATALOG_PATH}: the shared pin ${entry.name}`
  if (servers.some(({ name }) => name === entry.name))
    return (
      `${label} is also a catalog server: a server runs through the ` +
      'launcher or behind the proxy, never both'
    )
  const pinned = servers.find(
    ({ packageName }) => packageName === entry.package
  )
  if (pinned !== undefined)
    return `${label} pins ${entry.package}, which the catalog server ${pinned.name} already pins`
  if ([...seen.values()].includes(entry.name))
    return `${label} is listed more than once`
  return seen.has(entry.package)
    ? `${label} pins ${entry.package}, which the shared pin ${seen.get(entry.package)} already pins`
    : null
}

// A shared pin as a server of the block: the command is the one a proxy
// runs it with, from the folder that installs the pins.
const serverOf = ({ entry }) => ({
  capability: SHARED_CAPABILITY,
  commandLine: `node ${entryFileOf({ entry: entry.entry, packageName: entry.package })}`,
  docs: [],
  entry: entry.entry,
  inCatalog: true,
  name: entry.name,
  packageName: entry.package,
  version: entry.version
})

// A .mcp.json server named like a shared pin: its project-scope entry
// overrides the user-level one, so the pin would never be reached.
const configProblems = ({ config, pins }) => {
  const names = new Set(pins.map(({ name }) => name))
  return config
    .filter(({ name }) => names.has(name))
    .map(
      ({ name }) =>
        `${MCP_CONFIG_PATH}: ${name} is the name of a shared pin of ` +
        `${MCP_CATALOG_PATH}; a project-scope server overrides the ` +
        'user-level one of that name, so give one of them another name'
    )
}

/**
 * The catalog's shared pins, `{ pins, problems }`: each pin shaped as a
 * server of the block, an entry with a problem left out. `servers` are the
 * catalog's servers and `config` the .mcp.json servers, both as parsed by
 * mcp-docs.detect.mjs. A catalog with no `shared` list has no pin.
 */
export const parseSharedPins = ({ config = [], servers = [], text }) => {
  const shared = catalogValueOf({ text })?.shared
  if (shared === undefined) return { pins: [], problems: [] }
  if (!Array.isArray(shared))
    return {
      pins: [],
      problems: [`${MCP_CATALOG_PATH}: "shared" is not a list`]
    }
  const seen = new Map()
  const problems = []
  const pins = shared.flatMap((entry, index) => {
    const found =
      entryProblem({ entry, index }) ??
      clashProblem({ entry, seen, servers })
    if (found !== null) {
      problems.push(found)
      return []
    }
    seen.set(entry.package, entry.name)
    return [serverOf({ entry })]
  })
  return {
    pins,
    problems: [...problems, ...configProblems({ config, pins })]
  }
}

/**
 * The origin ATL_MCP_SHARED_ORIGIN = `value` names, `{ origin }`, or
 * `{ problem }`: an http or https URL with no path beyond `/`, no query, no
 * fragment and no credentials. The value itself is never echoed, so a
 * credential typed into it stays off the screen.
 */
export const originOf = ({ value }) => {
  if (!isText(value))
    return {
      problem:
        `${SHARED_ORIGIN_VARIABLE} is not set; set it at user level to the ` +
        `origin of the machine's proxy, such as ${ORIGIN_EXAMPLE}`
    }
  const refused = {
    problem:
      `${SHARED_ORIGIN_VARIABLE} is not an http or https origin (a scheme, ` +
      `a host and a port, nothing after them), such as ${ORIGIN_EXAMPLE}`
  }
  try {
    const url = new URL(value.trim())
    const isOrigin =
      WEB_PROTOCOLS.includes(url.protocol) &&
      url.pathname === ROOT_PATH &&
      url.search === '' &&
      url.hash === '' &&
      url.username === '' &&
      url.password === ''
    return isOrigin ? { origin: url.origin } : refused
  } catch {
    return refused
  }
}

const urlOf = ({ name, origin }) => `${origin}/servers/${name}/mcp`

const jsonLinesOf = ({ origin, pins, type }) =>
  JSON.stringify(
    Object.fromEntries(
      pins.map(({ name }) => [
        name,
        { type, url: urlOf({ name, origin }) }
      ])
    ),
    null,
    JSON_INDENT
  ).split('\n')

const tomlLinesOf = ({ origin, pins }) =>
  pins.flatMap(({ name }, index) => [
    ...(index === 0 ? [] : ['']),
    `[mcp_servers.${name}]`,
    `url = "${urlOf({ name, origin })}"`
  ])

/** The lines `pnpm mcp:shared` prints for `pins` reached at `origin`. */
export const userEntriesOf = ({ origin, pins }) => [
  `${LABEL}: the user-level entries of ${pins.length} shared server(s) at ` +
    `${origin}, from ${SHARED_ORIGIN_VARIABLE}; this command writes nothing`,
  '',
  CLAUDE_HEADING,
  ...jsonLinesOf({ origin, pins, type: CLAUDE_TYPE }),
  '',
  CODEX_HEADING,
  ...tomlLinesOf({ origin, pins }),
  '',
  OPENCODE_HEADING,
  ...jsonLinesOf({ origin, pins, type: OPENCODE_TYPE })
]

const refusedWith = ({ problems }) => ({
  code: EXIT_FAILED,
  errors: problems.map((problem) => `${LABEL}: ${problem}`),
  lines: []
})

/**
 * The run of `pnpm mcp:shared` over `catalogText` (the catalog's text, or
 * null), `configText` (the text of .mcp.json, or null) and `env`:
 * `{ code, errors, lines }`, the stdout lines in `lines` and the stderr lines
 * in `errors`. The shared list is refused exactly as verify:mcp-docs refuses
 * it, a .mcp.json server named like a pin included; a .mcp.json the gate
 * refuses for another reason is that gate's finding, not this command's.
 */
export const runShared = ({ catalogText, configText = null, env }) => {
  const catalog = parseCatalog({ text: catalogText })
  const shared = parseSharedPins({
    config: parseMcpConfig({ text: configText }).servers,
    servers: catalog.servers,
    text: catalogText
  })
  const problems = [...catalog.problems, ...shared.problems]
  if (problems.length > 0) return refusedWith({ problems })
  if (shared.pins.length === 0)
    return {
      code: EXIT_PRINTED,
      errors: [],
      lines: [
        `${LABEL}: ${MCP_CATALOG_PATH} pins no shared server; there is nothing to print`
      ]
    }
  const { origin, problem } = originOf({
    value: env[SHARED_ORIGIN_VARIABLE]
  })
  if (problem !== undefined) return refusedWith({ problems: [problem] })
  return {
    code: EXIT_PRINTED,
    errors: [],
    lines: userEntriesOf({ origin, pins: shared.pins })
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
  const { values } = parseArgs({
    options: { root: { default: ROOT, type: 'string' } }
  })
  const run = runShared({
    catalogText: readText({
      path: resolve(values.root, MCP_CATALOG_PATH)
    }),
    configText: readText({ path: resolve(values.root, MCP_CONFIG_PATH) }),
    env: process.env
  })
  run.lines.forEach((line) => process.stdout.write(`${line}\n`))
  run.errors.forEach((line) => process.stderr.write(`${line}\n`))
  process.exitCode = run.code
}
