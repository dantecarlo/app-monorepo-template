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
// See docs/mcp.md § "Optional: one shared copy of the documentation servers".
// ---------------------------------------------------------------------------

import {
  ENTRY_FILE,
  entryFileOf,
  EXACT_VERSION,
  isInsidePackage,
  MCP_CATALOG_PATH,
  MCP_CONFIG_PATH,
  NPM_NAME
} from '../mcp-docs.detect.mjs'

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
// a name or a package is used once, so no server is pinned twice.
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
  return seen.has(entry.name) ? `${label} is listed more than once` : null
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
  const seen = new Set()
  const problems = []
  const pins = shared.flatMap((entry, index) => {
    const found =
      entryProblem({ entry, index }) ??
      clashProblem({ entry, seen, servers })
    if (found !== null) {
      problems.push(found)
      return []
    }
    seen.add(entry.name)
    return [serverOf({ entry })]
  })
  return {
    pins,
    problems: [...problems, ...configProblems({ config, pins })]
  }
}
