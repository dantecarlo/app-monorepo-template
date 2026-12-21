// ---------------------------------------------------------------------------
// The pure half of `pnpm mcp:docs` and `pnpm verify:mcp-docs`: no filesystem,
// no network. It reads the MCP catalog and a project's .mcp.json into one
// list of servers, and reads, renders and replaces the generated block of
// docs/mcp.md.
//
// The block is a Markdown table between two markers. The end marker carries
// a digest of the lines between them, so a value or a line typed by hand is
// visible offline: only the updater writes a block whose digest matches.
// ---------------------------------------------------------------------------

import { createHash } from 'node:crypto'
import {
  AREAS,
  BLOCK_END,
  BLOCK_END_PREFIX,
  BLOCK_START,
  CATALOG_FIELDS,
  DATE_LENGTH,
  DEPENDENCY,
  DIGEST_LENGTH,
  ENTRY_FILE,
  EXACT_VERSION,
  HEADER,
  LAUNCHED,
  LAUNCHER,
  LINE_END,
  MCP_CATALOG_PATH,
  MCP_CONFIG_PATH,
  MCP_DOC_PATH,
  NODE,
  NODE_COMMAND,
  NODE_MODULES,
  NOT_ON_NPM,
  NO_VALUE,
  NPM_NAME,
  NPX,
  PROJECT_CAPABILITY,
  ROW_FIELDS,
  VERSIONED
} from './mcp-docs.constant.mjs'
export {
  AREAS,
  BLOCK_START,
  ENTRY_FILE,
  EXACT_VERSION,
  LAUNCHER,
  MCP_CATALOG_PATH,
  MCP_CONFIG_PATH,
  MCP_DOC_PATH,
  NOT_ON_NPM,
  NPM_NAME,
  PROJECT_CAPABILITY
} from './mcp-docs.constant.mjs'

const isText = ({ value }) =>
  typeof value === 'string' && value.trim() !== ''

const baseOf = ({ command }) => command.split(/[\\/]/u).pop()

const readJson = ({ path, text }) => {
  try {
    return { value: JSON.parse(text) }
  } catch (error) {
    return { problem: `${path} is not valid JSON: ${error.message}` }
  }
}

const npxPackageOf = ({ args }) => {
  const spec = args.find(
    (arg) => typeof arg === 'string' && !arg.startsWith('-')
  )
  if (spec === undefined) return null
  return spec.match(VERSIONED)?.groups.name ?? spec
}

const launchedPackageOf = ({ args }) =>
  typeof args[0] === 'string'
    ? (args[0].match(LAUNCHED)?.groups.name ?? null)
    : null

// The npm package a command runs: the first package argument of `npx`,
// without its version, or the package of a `node node_modules/<package>/…`
// launcher. Null for any other command, or for a name npm would refuse.
export const npmPackageOf = ({ args, command }) => {
  if (typeof command !== 'string' || !Array.isArray(args)) return null
  const base = baseOf({ command })
  const launcher = [
    { read: npxPackageOf, test: NPX },
    { read: launchedPackageOf, test: NODE_COMMAND }
  ].find(({ test }) => test.test(base))
  const name = launcher === undefined ? null : launcher.read({ args })
  return name !== null && NPM_NAME.test(name) ? name : null
}

// The file the launcher runs for a catalog server, relative to the root:
// the package's own bin file, where a root devDependency installs it.
export const entryFileOf = ({ entry, packageName }) =>
  `${NODE_MODULES}/${packageName}/${entry}`

// The name a `node scripts/mcp/launch.mjs <name>` command gives the
// launcher, null when it gives none, and undefined for any other command.
export const launchedNameOf = ({ args, command }) => {
  if (typeof command !== 'string' || !Array.isArray(args)) return undefined
  if (!NODE_COMMAND.test(baseOf({ command })) || args[0] !== LAUNCHER)
    return undefined
  return typeof args[1] === 'string' ? args[1] : null
}

const launcherLineOf = ({ name }) => `node ${LAUNCHER} ${name}`

const commandLineOf = ({ args, command }) =>
  [command, ...(Array.isArray(args) ? args : [])].join(' ')

// A relative POSIX path that stays inside the package: no leading `/`, no
// `.` or `..` segment, no empty segment, no backslash.
export const isInsidePackage = ({ entry }) =>
  !entry.includes('\\') &&
  entry
    .split('/')
    .every(
      (segment) => segment !== '' && segment !== '.' && segment !== '..'
    )

// `node scripts/mcp/launch.mjs <its own name>` (decision 61), and nothing
// after it: the launcher reads the entry and the server args itself.
const isLaunched = ({ args, name }) =>
  Array.isArray(args) &&
  args.length === 2 &&
  args[0] === LAUNCHER &&
  args[1] === name

const isWordList = ({ value }) =>
  value === undefined ||
  (Array.isArray(value) && value.every((arg) => isText({ value: arg })))

const commandProblem = ({ entry, label }) => {
  const launched = launcherLineOf({ name: entry.name })
  const runs = `${MCP_CATALOG_PATH}: ${label} runs ${commandLineOf(entry)}`
  if (NPX.test(baseOf({ command: entry.command })))
    return (
      `${runs}; a catalog command never goes through npx: it is ` +
      `\`${launched}\`, which runs ` +
      `${entryFileOf({ entry: entry.entry, packageName: entry.package })} ` +
      '(decision 61)'
    )
  if (entry.command !== NODE)
    return `${runs}; the command of an npm server is \`node\` (decision 61)`
  if (!EXACT_VERSION.test(entry.version))
    return (
      `${MCP_CATALOG_PATH}: ${label} pins ${entry.version}, which is not an ` +
      'exact version: a catalog version is one release, such as 1.2.3, ' +
      'never a range, `latest` or a tag'
    )
  if (!isInsidePackage({ entry: entry.entry }))
    return (
      `${MCP_CATALOG_PATH}: ${label} names the entry ${entry.entry}, which ` +
      'is not a relative path inside its package'
    )
  if (!ENTRY_FILE.test(entry.entry))
    return (
      `${MCP_CATALOG_PATH}: ${label} names the entry ${entry.entry}, which ` +
      'is not a .js, .mjs or .cjs file: the launcher imports a file, never ' +
      'a directory'
    )
  if (!isLaunched({ args: entry.args, name: entry.name }))
    return (
      `${runs}; a catalog command is \`${launched}\`: the launcher reads ` +
      'its entry and its server args from the catalog (decision 61)'
    )
  return null
}

const entryProblem = ({ entry, index }) => {
  const label = isText({ value: entry?.name })
    ? entry.name
    : `entry ${index}`
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry))
    return `${MCP_CATALOG_PATH}: ${label} is not an object`
  const missing = CATALOG_FIELDS.filter(
    (field) => !isText({ value: entry[field] })
  )
  if (missing.length > 0)
    return `${MCP_CATALOG_PATH}: ${label} has no ${missing.join(', ')}`
  if (!AREAS.includes(entry.area))
    return `${MCP_CATALOG_PATH}: ${label} names the area ${entry.area}, which is not one of ${AREAS.join(', ')}`
  if (!NPM_NAME.test(entry.package))
    return `${MCP_CATALOG_PATH}: ${label} names ${entry.package}, which is not an npm package name`
  if (!isWordList({ value: entry.serverArgs }))
    return `${MCP_CATALOG_PATH}: ${label} has serverArgs that are not a list of non-empty strings`
  const command = commandProblem({ entry, label })
  if (command !== null) return command
  if (
    !Array.isArray(entry.docs) ||
    !entry.docs.every((path) => isText({ value: path }))
  ) {
    return `${MCP_CATALOG_PATH}: ${label} has no docs list (an empty list is allowed)`
  }
  return null
}

// `{ problems, servers }`: every entry with a problem is left out of
// `servers`, so a caller judges the catalog only once `problems` is empty.
export const parseCatalog = ({ text }) => {
  if (text === null)
    return { problems: [`${MCP_CATALOG_PATH} is missing`], servers: [] }
  const { problem, value } = readJson({ path: MCP_CATALOG_PATH, text })
  if (problem) return { problems: [problem], servers: [] }
  if (!Array.isArray(value?.servers)) {
    return {
      problems: [`${MCP_CATALOG_PATH} has no "servers" array`],
      servers: []
    }
  }
  const seen = new Set()
  const problems = []
  const servers = value.servers.flatMap((entry, index) => {
    const found = entryProblem({ entry, index })
    if (found) {
      problems.push(found)
      return []
    }
    if (seen.has(entry.name)) {
      problems.push(
        `${MCP_CATALOG_PATH}: ${entry.name} is listed more than once`
      )
      return []
    }
    seen.add(entry.name)
    return [
      {
        area: entry.area,
        capability: entry.capability,
        commandLine: commandLineOf(entry),
        docs: entry.docs,
        entry: entry.entry,
        name: entry.name,
        packageName: entry.package,
        serverArgs: entry.serverArgs ?? [],
        version: entry.version
      }
    ]
  })
  return { problems, servers }
}

// A project's .mcp.json, or none: `{ problems, servers }`, each server with
// the npm package its command runs, or null; its command line, or null for
// a server with no command (a remote URL); what `launchedNameOf` reads from
// it; and its `args` and `command` as .mcp.json has them.
export const parseMcpConfig = ({ text }) => {
  if (text === null) return { problems: [], servers: [] }
  const { problem, value } = readJson({ path: MCP_CONFIG_PATH, text })
  if (problem) return { problems: [problem], servers: [] }
  const entries = value?.mcpServers
  if (
    entries === null ||
    typeof entries !== 'object' ||
    Array.isArray(entries)
  ) {
    return {
      problems: [`${MCP_CONFIG_PATH} has no "mcpServers" object`],
      servers: []
    }
  }
  return {
    problems: [],
    servers: Object.entries(entries).map(([name, definition]) => ({
      args: definition?.args,
      command: definition?.command,
      commandLine:
        typeof definition?.command === 'string'
          ? commandLineOf(definition)
          : null,
      launches: launchedNameOf({
        args: definition?.args,
        command: definition?.command
      }),
      name,
      packageName: npmPackageOf({
        args: definition?.args,
        command: definition?.command
      })
    }))
  }
}

const byName = (left, right) =>
  left.name < right.name ? -1 : Number(left.name > right.name)

// A catalog server as .mcp.json runs it: the project decides its package
// and its command, and the catalog's pin holds only while both name the
// same package.
const asRun = ({ ran, server }) => {
  const samePackage = ran.packageName === server.packageName
  return {
    ...server,
    commandLine: ran.commandLine,
    entry: samePackage ? server.entry : null,
    packageName: ran.packageName,
    version: samePackage ? server.version : null
  }
}

// A .mcp.json server that runs the launcher runs the package of the
// catalog server it names; any other keeps the package its command names.
const withLaunchedPackage = ({ byCatalogName, ran }) =>
  byCatalogName.has(ran.launches)
    ? { ...ran, packageName: byCatalogName.get(ran.launches).packageName }
    : ran

// Every server of the catalog and of .mcp.json, by name, each saying which
// of the two lists it. A catalog server keeps its capability, docs and pin;
// .mcp.json, which is what the project runs, decides its package and its
// command, a launcher command running the package of the catalog server it
// names. A server only in .mcp.json has no docs and no pin. `shared` holds
// the catalog's shared pins, already shaped as servers (scripts/mcp/
// shared.mjs), listed as they are.
export const listServers = ({ catalog, config: runs, shared = [] }) => {
  const byCatalogName = new Map(
    catalog.map((server) => [server.name, server])
  )
  const config = runs.map((ran) =>
    withLaunchedPackage({ byCatalogName, ran })
  )
  const configured = new Map(config.map((server) => [server.name, server]))
  const listed = catalog.map((server) => ({
    ...(configured.has(server.name)
      ? asRun({ ran: configured.get(server.name), server })
      : server),
    inCatalog: true
  }))
  const known = new Set(catalog.map(({ name }) => name))
  const extra = config
    .filter(({ name }) => !known.has(name))
    .map(({ commandLine, name, packageName }) => ({
      capability: PROJECT_CAPABILITY,
      commandLine,
      docs: [],
      entry: null,
      inCatalog: false,
      name,
      packageName,
      version: null
    }))
  return [...listed, ...extra, ...shared].sort(byName)
}

// The arguments a .mcp.json entry gives after the server's name, which
// the launcher appends after the catalog's serverArgs (expo-mcp's
// `--dev-server-url <url>`), must all be strings.
const extraArgsProblem = ({ runs, server }) =>
  server.args.slice(2).every((arg) => typeof arg === 'string')
    ? null
    : `${runs}; every argument after the server's name is a string the ` +
      'launcher passes on to the server'

// Why one .mcp.json server named like a catalog server does not run as
// one, or null: `node scripts/mcp/launch.mjs <its name>`, then string args.
const catalogServerProblem = ({ runs, server }) =>
  NODE_COMMAND.test(baseOf({ command: server.command ?? '' })) &&
  launchedNameOf({ args: server.args, command: server.command }) ===
    server.name
    ? extraArgsProblem({ runs, server })
    : `${runs}; a catalog server runs ` +
      `\`${launcherLineOf({ name: server.name })}\`, which starts it by ` +
      'its area (decision 61)'

// Why one other .mcp.json server that runs the launcher gives it no
// catalog name first, or an argument after it that is not a string, or
// null.
const launcherEntryProblem = ({ names, runs, server }) => {
  if (server.launches === null)
    return (
      `${runs}; the launcher takes the name of one catalog server first, ` +
      'and it has none'
    )
  if (!names.has(server.launches))
    return (
      `${runs}; the launcher takes the name of one catalog server first, ` +
      `and ${server.launches} is none`
    )
  return extraArgsProblem({ runs, server })
}

// Each .mcp.json server the launcher does not run as it must: one named
// like a catalog server that is not `node scripts/mcp/launch.mjs <its
// name>`, one that runs the launcher with no catalog name, and one that
// passes the launcher an argument after the name that is not a string.
export const launcherProblems = ({ catalog, config }) => {
  const names = new Set(catalog.map(({ name }) => name))
  return config
    .map((server) => {
      const runs = `${MCP_CONFIG_PATH}: ${server.name} runs ${server.commandLine ?? 'no command'}`
      if (names.has(server.name))
        return catalogServerProblem({ runs, server })
      return server.launches === undefined
        ? null
        : launcherEntryProblem({ names, runs, server })
    })
    .filter((problem) => problem !== null)
}

export const digestOf = ({ lines }) =>
  createHash('sha256')
    .update(lines.join('\n'))
    .digest('hex')
    .slice(0, DIGEST_LENGTH)

const code = ({ text }) => (text === null ? NO_VALUE : `\`${text}\``)

// A row's cells: the devDependency line a project adds for a pinned server,
// the command a client runs, and the registry's latest release.
const cellsOf = (row) => [
  row.name,
  row.capability,
  code({ text: row.packageName }),
  code({
    text:
      row.version === null
        ? null
        : `"${row.packageName}": "${row.version}"`
  }),
  code({ text: row.command }),
  row.latest ?? NOT_ON_NPM,
  row.published ?? NO_VALUE,
  row.checked ?? NO_VALUE
]

const tableLine = ({ cells, widths }) =>
  `| ${cells.map((cell, index) => cell.padEnd(widths[index])).join(' | ')} |`

const tableOf = ({ rows }) => {
  const body = rows.map(cellsOf)
  const widths = HEADER.map((title, index) =>
    Math.max(title.length, ...body.map((cells) => cells[index].length))
  )
  return [
    tableLine({ cells: HEADER, widths }),
    tableLine({
      cells: widths.map((width) => '-'.repeat(width)),
      widths
    }),
    ...body.map((cells) => tableLine({ cells, widths }))
  ]
}

// The block's lines, markers included, as the updater writes them.
export const renderBlock = ({ rows }) => {
  const lines = tableOf({ rows })
  return [
    BLOCK_START,
    ...lines,
    `${BLOCK_END_PREFIX} digest:${digestOf({ lines })} -->`
  ]
}

const valueOf = ({ cell }) => (cell === NO_VALUE ? null : cell)

const unquoted = ({ cell }) =>
  valueOf({ cell })?.replace(/^`(.*)`$/u, '$1') ?? null

// The version of a devDependency cell, or the cell itself when it is not
// one, so a comparison with the catalog names what the block holds.
const pinOf = ({ cell }) => {
  const text = unquoted({ cell })
  return text === null
    ? null
    : (text.match(DEPENDENCY)?.groups.version ?? text)
}

const rowOf = (line) => {
  const cells = line
    .replace(/^\|/u, '')
    .replace(/\|$/u, '')
    .split('|')
    .map((cell) => cell.trim())
  if (cells.length !== HEADER.length) return null
  const [
    name,
    capability,
    packageCell,
    dependency,
    command,
    latest,
    published,
    checked
  ] = cells
  return {
    capability,
    checked: valueOf({ cell: checked }),
    command: unquoted({ cell: command }),
    latest: latest === NOT_ON_NPM ? null : latest,
    name,
    packageName:
      valueOf({ cell: packageCell })?.replaceAll('`', '') ?? null,
    published: valueOf({ cell: published }),
    version: pinOf({ cell: dependency })
  }
}

// `{ problem }`, or the block of `text`: the index of its markers, the
// lines between them, the digest its end marker records, and its rows.
export const readBlock = ({ text }) => {
  const lines = text.split(LINE_END)
  const start = lines.indexOf(BLOCK_START)
  if (start === -1)
    return {
      problem: `${MCP_DOC_PATH} has no "${BLOCK_START}" marker`
    }
  const end = lines.findIndex(
    (line, index) => index > start && line.startsWith(BLOCK_END_PREFIX)
  )
  const endMatch = end === -1 ? null : lines[end].match(BLOCK_END)
  if (endMatch === null)
    return {
      problem: `${MCP_DOC_PATH} has no "${BLOCK_END_PREFIX} … -->" marker after its start marker`
    }
  const body = lines.slice(start + 1, end)
  const [, , ...rowLines] = body
  return {
    body,
    digest: endMatch.groups.digest ?? null,
    end,
    rows: rowLines.map(rowOf).filter((row) => row !== null),
    start
  }
}

// `text` with its block replaced by one rendered from `rows`, in the line
// endings `text` already uses.
export const replaceBlock = ({ rows, text }) => {
  const block = readBlock({ text })
  if (block.problem) return block
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text.split(LINE_END)
  return {
    text: [
      ...lines.slice(0, block.start),
      ...renderBlock({ rows }),
      ...lines.slice(block.end + 1)
    ].join(eol)
  }
}

export const dateOf = ({ time }) => time.slice(0, DATE_LENGTH)

const sameRow = ({ next, previous }) =>
  previous !== undefined &&
  ROW_FIELDS.every((field) => previous[field] === next[field])

// The rows a run writes; the servers whose latest release changed; and the
// servers whose pin changed or that are new in the block, whose docs a
// person re-reads. `latest` maps a server's name to `{ published, version }`;
// a server with no npm package has none. A row that did not change keeps
// its checked date, so a run that finds nothing new renders the block it
// read.
export const planRows = ({ latest, previous, servers, today }) => {
  const before = new Map(previous.map((row) => [row.name, row]))
  const released = []
  const repinned = []
  const rows = servers.map((server) => {
    const found = latest.get(server.name)
    const next = {
      capability: server.capability,
      checked: null,
      command: server.commandLine,
      latest: found?.version ?? null,
      name: server.name,
      packageName: server.packageName,
      published: found ? dateOf({ time: found.published }) : null,
      version: server.version
    }
    const old = before.get(server.name)
    if (found && old?.latest !== next.latest) {
      released.push({
        from: old?.latest ?? null,
        name: server.name,
        to: next.latest
      })
    }
    if (old === undefined || old.version !== next.version)
      repinned.push({ docs: server.docs, name: server.name })
    if (sameRow({ next, previous: old })) return old
    return { ...next, checked: found ? today : null }
  })
  return { released, repinned, rows }
}
