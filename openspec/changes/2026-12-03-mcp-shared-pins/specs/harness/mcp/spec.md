# Delta: harness/mcp

> **Change:** `2026-12-03-mcp-shared-pins`

## ADDED Requirements

### Requirement: MCP-17 — The catalog's shared list holds npm pins and nothing else

The MCP catalog `.agents/contracts/mcp-servers.json` MAY hold a `shared` list, the servers a
machine's proxy serves once for every session. When it does, `pnpm verify:mcp-docs` SHALL refuse,
naming the entry: a `shared` that is not a list; an entry that is not an object; an entry without
a `name`, `package`, `version` or `entry`; an entry with any other field, so no URL, host or port
is ever committed; a name that is not lower-case words joined by hyphens, a package that is not
an npm name, a version that is not exact, and an entry that is not a `.js`, `.mjs` or `.cjs` file
inside its package; a name listed twice, a name a catalog server already has, and a package a
catalog server already pins; and a `.mcp.json` server named like a shared pin, since a
project-scope entry overrides the user-level one of that name.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a shared list the block lists

- **GIVEN** a catalog whose `shared` list pins `context7` and `lottiefiles-creator`, and a block
  the updater wrote with their rows
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it passes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared pin the block lists passes"

#### Scenario: a shared list that is not a list

- **GIVEN** a catalog whose `shared` is an object
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once, naming `shared`
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared list that is not an array is refused"

#### Scenario: an entry that is not a pin

- **GIVEN** a `shared` list holding a string, and an entry without its `version` and `entry`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming the entry and the missing fields
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared entry that is not an object, or that lacks a field, is refused"

#### Scenario: an address committed with a pin

- **GIVEN** a shared pin with a `url`, and one with a `port`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming the field and `ATL_MCP_SHARED_ORIGIN`
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared pin with a field beyond name, package, version and entry is refused"

#### Scenario: a malformed pin

- **GIVEN** shared pins whose name is `Context 7`, whose package is `Not A Name`, whose version is
  `^4.7.3`, whose entry is `../other/index.js`, and whose entry is `dist`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming each value
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared pin whose name, package, version or entry is malformed is refused"

#### Scenario: a pin taken twice

- **GIVEN** a shared pin named `expo`, a catalog server's name; one pinning `next-devtools-mcp`, a
  catalog server's package; and a name listed twice
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming each
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared pin named like a catalog server, pinning a catalog server's package or listed twice is refused"

#### Scenario: a project server under a shared name

- **GIVEN** a `.mcp.json` with a server named `context7`, a shared pin's name
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once, naming the server and the user-level entry it would override
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json server named like a shared pin is refused"

#### Scenario: the committed catalog

- **GIVEN** the committed catalog, which pins `@upstash/context7-mcp` 4.7.3 and
  `@lottiefiles/creator-mcp` 0.2.3 as shared
- **WHEN** `pnpm verify:mcp-docs` runs in `pnpm validate`
- **THEN** it passes
- **Test:** Not covered — no suite reads the committed catalog's shared list; the gate judges it in `pnpm validate`

### Requirement: MCP-18 — The block lists each shared pin, and the gate holds it

`pnpm mcp:docs` SHALL list each shared pin in the generated block of `docs/mcp.md` as a row with
the capability `shared`, its package, its `"<package>": "<version>"` line, the command a proxy
runs it with, `node node_modules/<package>/<entry>`, and the registry's latest release; ask the
registry for its package; and print its `bump:`, `waits:` and `major:` lines as it does a catalog
server's, naming no doc to review. `pnpm verify:mcp-docs` SHALL fail when a shared pin's row is
missing from the block, or differs from the catalog in its package, capability, pinned version or
command.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the updater lists a shared pin

- **GIVEN** a catalog with one server and the shared pin `context7` pinned at `4.7.3`, and a
  registry whose `latest` of `@upstash/context7-mcp`, `4.9.3`, is two days old
- **WHEN** `pnpm mcp:docs` runs
- **THEN** the block holds a `context7` row with the capability `shared`,
  `"@upstash/context7-mcp": "4.7.3"`, the command
  `node node_modules/@upstash/context7-mcp/dist/index.js` and the latest `4.9.3`; the registry was
  asked for `@upstash/context7-mcp`; the output holds its bump to `4.9.3` and no `review:` line
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a shared pin is listed with its pin, the command a proxy runs and its latest release, and its bump is reported"

#### Scenario: a shared pin the block does not list

- **GIVEN** a catalog with a shared pin, and a block without its row
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once, naming the pin and `pnpm mcp:docs`
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared pin missing from the block fails"

#### Scenario: a shared row that differs from the catalog

- **GIVEN** a block whose shared row records another pinned version than the catalog's
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once, naming the pin, the block's version and the catalog's
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a shared pin whose row differs from the catalog fails"

### Requirement: MCP-19 — `pnpm mcp:shared` prints each client's user-level entries, and writes nothing

`pnpm mcp:shared` (`scripts/mcp/shared.mjs`) SHALL read the catalog's shared pins and the origin
the user-level variable `ATL_MCP_SHARED_ORIGIN` holds, an `http` or `https` origin with no path,
query or credentials, a trailing slash allowed, and print for each pin, in the catalog's order,
its URL `<origin>/servers/<name>/mcp` as three blocks: Claude Code's entries of `type: "http"` for
`mcpServers` of `~/.claude.json`, Codex's `[mcp_servers.<name>]` tables with `url` for
`~/.codex/config.toml`, and OpenCode's entries of `type: "remote"` for `mcp` of
`~/.config/opencode/opencode.json`, then exit 0. It SHALL write no file. A catalog it cannot read
or whose shared list `pnpm verify:mcp-docs` refuses SHALL exit 1, naming each problem on stderr; a
catalog with no shared pin SHALL print one line saying so and exit 0; and a variable that is
unset, empty or not such an origin SHALL exit 1 with one stderr line naming the variable. In
every exit 1 it prints no entry.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the three clients

- **GIVEN** a catalog whose shared pins are `context7` and `lottiefiles-creator`, and
  `ATL_MCP_SHARED_ORIGIN=http://127.0.0.1:3710`
- **WHEN** the command runs
- **THEN** it exits 0 and prints a header naming two servers, the origin and the variable, then
  the Claude Code JSON, the Codex TOML and the OpenCode JSON, each naming both pins at
  `http://127.0.0.1:3710/servers/<name>/mcp`
- **Test:** `scripts/mcp/shared.test.mjs` › "the entries of Claude Code, Codex and OpenCode name each shared pin at <origin>/servers/<name>/mcp"

#### Scenario: a trailing slash

- **GIVEN** `ATL_MCP_SHARED_ORIGIN=https://proxy.example:8443/`
- **WHEN** the command runs
- **THEN** each URL is `https://proxy.example:8443/servers/<name>/mcp`, with no double slash
- **Test:** `scripts/mcp/shared.test.mjs` › "an origin with a trailing slash prints the same URLs as one without"

#### Scenario: no origin

- **GIVEN** `ATL_MCP_SHARED_ORIGIN` unset, then empty
- **WHEN** the command runs
- **THEN** each exits 1 with one stderr line naming `ATL_MCP_SHARED_ORIGIN`, and prints no entry
- **Test:** `scripts/mcp/shared.test.mjs` › "an unset or empty ATL_MCP_SHARED_ORIGIN exits 1 naming the variable, and prints no entry"

#### Scenario: an origin that is not one

- **GIVEN** `ATL_MCP_SHARED_ORIGIN` set to `127.0.0.1:3710`, `ftp://127.0.0.1:3710`,
  `http://127.0.0.1:3710/servers`, `http://127.0.0.1:3710/?token=1` and
  `http://user:secret@127.0.0.1:3710`
- **WHEN** the command runs
- **THEN** each exits 1 with one stderr line naming the variable and not the value, and prints no
  entry
- **Test:** `scripts/mcp/shared.test.mjs` › "an origin that is not an http or https origin exits 1 naming the variable, and prints no entry"

#### Scenario: a catalog it cannot use

- **GIVEN** no catalog, then a catalog whose shared pin has a `url`
- **WHEN** the command runs with a valid origin
- **THEN** each exits 1, names the problem on stderr, and prints no entry
- **Test:** `scripts/mcp/shared.test.mjs` › "a catalog that cannot be read, or a shared list the gate refuses, exits 1 and prints no entry"

#### Scenario: no shared pin

- **GIVEN** a catalog with no `shared` list, and no origin
- **WHEN** the command runs
- **THEN** it exits 0 with one line saying the catalog pins no shared server
- **Test:** `scripts/mcp/shared.test.mjs` › "a catalog with no shared pin says so and exits 0"

#### Scenario: the command as a process

- **GIVEN** a scratch tree with a catalog that pins one shared server, and the variable set
- **WHEN** `node scripts/mcp/shared.mjs --root <tree>` runs as a process
- **THEN** it exits 0, prints the pin's URL, and every file of the tree is byte-identical, with no
  file added
- **Test:** `scripts/mcp/shared.test.mjs` › "the command as a process prints the entries and writes nothing"

#### Scenario: the command and its suite

- **GIVEN** the root `package.json`
- **WHEN** its scripts are read
- **THEN** `mcp:shared` runs `node scripts/mcp/shared.mjs`, and `mcp:launch:test`, a step of the
  gate, runs every suite of `scripts/mcp/`
- **Test:** `scripts/mcp/shared.test.mjs` › "mcp:shared is a script of the root package.json, and mcp:launch:test runs this suite"

#### Scenario: a client reaches the proxy

- **GIVEN** a machine running a proxy that serves the shared pins, and the printed entries in each
  client's user-level file
- **WHEN** a session starts
- **THEN** the client reaches each shared server
- **Test:** Not covered — no test starts a proxy or a client; the `/servers/<name>/mcp` path is the one mcp-proxy gives a named server, which Certifipago's `9fdf247a1` committed and ran
