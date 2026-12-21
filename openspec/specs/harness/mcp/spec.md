# harness/mcp — living spec

> **Governs:** `.agents/contracts/mcp-servers.json`, `scripts/mcp-docs.detect.mjs`, `scripts/mcp-docs.constant.mjs`, `scripts/update-mcp-docs.mjs`, `scripts/update-mcp-docs.constant.mjs`, `scripts/verify-mcp-docs.mjs`, `scripts/verify-mcp-docs.constant.mjs`, `scripts/mcp/launch.mjs`, `scripts/mcp/launch.constant.mjs`, `scripts/mcp/measure.mjs`, `scripts/mcp/measure.constant.mjs`, `scripts/mcp/shared.mjs`, `scripts/mcp/shared.constant.mjs`
> **ID prefix:** `MCP`
> **Derived from:** `docs/mcp.md`

<!-- region template-maintainer -->
> **Derived from:** `docs/INIT_AND_HARNESS_PLAN.md`

<!-- endregion template-maintainer -->
> **Verified against the code:** 2026-12-19 at `4aeab003`

## Purpose

The MCP unit of the harness keeps the project's MCP servers pinned and launched directly
(decision 61), and their documentation current. It owns the catalog of servers the template can
configure, each with its area (`web` or `mobile`), pinned to an exact version and run as
`node scripts/mcp/launch.mjs <name>`; the launcher, which starts a server only in a session whose
`ATL_MCP_AREA` names its area and imports `node_modules/<package>/<entry>` in its own process,
after a bounded sweep of the orphans a dead session left, at most every 10 minutes per machine;
`pnpm mcp:measure`, which counts the machine's MCP servers and agent sessions and changes nothing;
the catalog's `shared` list, the npm pins a machine's proxy serves once for every session, with no
address committed, and `pnpm mcp:shared`, which prints each client's user-level entries for them
at the origin `ATL_MCP_SHARED_ORIGIN` holds and writes nothing; the updater that asks the npm registry for each server's releases, rewrites the generated block of
`docs/mcp.md` and reports the pin bumps a newer release makes possible; and the offline gate
that holds the catalog's entries and that block to the catalog and the project's .mcp.json.
Writing .mcp.json and the root devDependencies belongs to `/init`, applying a bump to whoever
reads the report, the prose of the doc to whoever re-reads it when the updater names it, and
running the proxy and writing a client's user-level files to the person; the reaper the sweep runs (harness/process-reaper) and the gate helpers of the other harness scripts
are not part of this unit.

## Requirements

### Requirement: MCP-01 — One pinned catalog entry per server, run through the launcher

The MCP catalog `.agents/contracts/mcp-servers.json` SHALL hold one entry per MCP server, with
its name, its `area` (`web` or `mobile`, no other value), the capability that selects it, its npm
package, an exact `version` (never a range, `latest` or a tag), the `entry` bin file as a relative
path inside the package that ends in `.js`, `.mjs` or `.cjs` (a file the launcher can import, never
a directory), the server's own arguments as `serverArgs` when it takes any (a list of non-empty
strings), the command `node`, never `npx`, with args exactly `scripts/mcp/launch.mjs <name>`, and
the repository docs that describe it, each of which exists.

**Evidence:** `.agents/contracts/mcp-servers.json:2`, `scripts/mcp-docs.constant.mjs:5-13`,
`scripts/mcp-docs.constant.mjs:89`, `scripts/mcp-docs.detect.mjs:127-172`, `scripts/mcp-docs.detect.mjs:174-200`,
`scripts/mcp-docs.detect.mjs:204-245`, `scripts/verify-mcp-docs.mjs:61-69`

#### Scenario: an entry runs npx

- **GIVEN** a catalog entry whose command is `npx -y expo-mcp`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the entry and the launcher command it owes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry that runs npx is refused"

#### Scenario: an entry has no version

- **GIVEN** a catalog entry without `version`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the entry and the missing field
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry with no version is refused"

#### Scenario: a version that is not exact

- **GIVEN** three catalog entries pinned to `^0.2.4`, `latest` and `next`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming each value
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog version that is a range, latest or a tag is refused"

#### Scenario: an entry has no area

- **GIVEN** a catalog entry without `area`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the entry and the missing field
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry with no area is refused"

#### Scenario: an area outside the set

- **GIVEN** catalog entries whose area is `desktop` and `Web`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming each value and `web, mobile`
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog area other than web or mobile is refused"

#### Scenario: the args do not run the launcher

- **GIVEN** a catalog entry whose args are the direct `node_modules/<package>/<entry>`, and one
  whose args launch another server's name
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming each and the `scripts/mcp/launch.mjs <name>` it owes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry whose args do not run the launcher with its own name is refused"

#### Scenario: an entry that leaves its package

- **GIVEN** a catalog entry whose `entry` is `../other/index.js`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the entry
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry whose entry leaves its package is refused"

#### Scenario: an entry that is not a JavaScript file

- **GIVEN** catalog entries whose `entry` is `dist` and `bin/server`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming each and `.js, .mjs or .cjs`
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry whose entry is not a .js, .mjs or .cjs file is refused"

#### Scenario: a command other than node

- **GIVEN** a catalog entry whose command is `pnpm`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the entry and `node`
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog npm server whose command is not node is refused"

#### Scenario: an entry passes its own arguments to the server

- **GIVEN** a catalog entry with `serverArgs` `["mcp"]`, listed by the block
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it passes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry with its own server args passes"

#### Scenario: server args that are not a list of words

- **GIVEN** catalog entries whose `serverArgs` is the string `mcp`, and a list holding an empty
  string
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per entry, naming each
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry whose server args are not a list of words is refused"

#### Scenario: an entry names a doc that is gone

- **GIVEN** a catalog entry whose docs name a file the repository does not have
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the entry and the path
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog doc that does not exist is refused"

#### Scenario: a malformed catalog

- **GIVEN** a catalog that is missing, is not JSON or has no `servers` array, or an entry that is
  not an object, lacks a field, names a package that is not an npm name, has no docs list or
  repeats a name
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming what is wrong
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a missing catalog is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog that is not JSON is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog with no servers array is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry that is not an object is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry without its fields is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog package that is not an npm name is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog entry with no docs list is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a server listed twice in the catalog is refused"

### Requirement: MCP-02 — Every server the project can run is listed

`pnpm mcp:docs` SHALL list every server of the catalog and of the project's .mcp.json when one
exists, a server only in .mcp.json under the capability `project`, with the npm package its
command runs through `npx`, through `node node_modules/<package>/…` or through
`node scripts/mcp/launch.mjs <catalog name>`, which runs that catalog server's package, and a
server whose command is none of them as `not on npm`, with no version and no registry request.

**Evidence:** `scripts/mcp-docs.detect.mjs:85-108`, `scripts/mcp-docs.detect.mjs:251-286`,
`scripts/mcp-docs.detect.mjs:294-346`, `scripts/update-mcp-docs.mjs:263-282`,
`scripts/update-mcp-docs.mjs:401-405`

#### Scenario: a project adds a server of its own

- **GIVEN** a .mcp.json that runs a server the catalog does not list, through `npx`
- **WHEN** `pnpm mcp:docs` runs
- **THEN** the block lists it with the capability `project`, its package and its latest version
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a .mcp.json server outside the catalog is listed"

#### Scenario: a project server launched from node_modules

- **GIVEN** a .mcp.json server that runs `node node_modules/@acme/mcp-server/dist/cli.js`
- **WHEN** `pnpm mcp:docs` runs
- **THEN** the block lists it under `project` with the package `@acme/mcp-server`, its command and
  its latest version, and no devDependency
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a .mcp.json server launched from node_modules is listed with its package"

#### Scenario: a .mcp.json server through the launcher

- **GIVEN** a .mcp.json whose `expo` runs `node scripts/mcp/launch.mjs expo`, and whose
  `docs-expo` runs `node scripts/mcp/launch.mjs expo` too
- **WHEN** `pnpm mcp:docs` runs
- **THEN** `expo` keeps its catalog row with its pin, `docs-expo` is listed under `project` with
  the package `expo-mcp` and no devDependency, and the registry is asked for `expo-mcp`
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a .mcp.json server that runs the launcher is listed with its catalog package"

#### Scenario: a server that is not an npm package

- **GIVEN** a .mcp.json server whose command runs a local script, or a remote URL
- **WHEN** `pnpm mcp:docs` runs
- **THEN** the block lists it as `not on npm`, with no version, and the registry is never asked
  for it
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a non-npm command is listed as not on npm"

### Requirement: MCP-03 — A changed pin rewrites the block and names the docs to review

`pnpm mcp:docs` SHALL ask the npm registry for each package's `latest` dist-tag and its publish
time, rewrite only the generated block of `docs/mcp.md`, which shows per server its devDependency
line `"<package>": "<version>"`, the command a client runs (`node scripts/mcp/launch.mjs <name>`
for a catalog server) and its latest release, and print each catalog doc of a server whose pinned
version changed, or that is new in the block, as `review: <path>`, never rewriting that doc.

**Evidence:** `scripts/update-mcp-docs.mjs:143-181`, `scripts/update-mcp-docs.mjs:263-282`,
`scripts/update-mcp-docs.mjs:325-344`, `scripts/update-mcp-docs.mjs:430`, `scripts/update-mcp-docs.mjs:459`,
`scripts/mcp-docs.detect.mjs:410-428`, `scripts/mcp-docs.detect.mjs:532-544`,
`scripts/mcp-docs.detect.mjs:582-583`

#### Scenario: one pin changed

- **GIVEN** a block the updater wrote, then a catalog whose pin of one server moved to a new
  version and entry
- **WHEN** `pnpm mcp:docs` runs
- **THEN** that server's row shows the new devDependency line and still the launcher command, the
  other row is unchanged, the doc outside the block and the catalog docs are byte-identical, and
  the output holds `review: <path>` for that server's docs only
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a changed pin rewrites its row and prints the review paths"

### Requirement: MCP-04 — Nothing new, nothing written

`pnpm mcp:docs` SHALL leave `docs/mcp.md` unwritten when every server's pinned version, command,
latest version, package and capability match the block, whatever the date of the run.

**Evidence:** `scripts/mcp-docs.detect.mjs:548-550`, `scripts/mcp-docs.detect.mjs:584`,
`scripts/update-mcp-docs.mjs:430-443`

#### Scenario: a second run on a later day

- **GIVEN** a block the updater wrote, and a registry that still answers the same versions
- **WHEN** `pnpm mcp:docs` runs on a later day
- **THEN** the doc is not written, and no review path is printed
- **Test:** `scripts/update-mcp-docs.test.mjs` › "an unchanged version writes nothing"

### Requirement: MCP-05 — A failure writes nothing

`pnpm mcp:docs` SHALL exit non-zero and leave `docs/mcp.md` byte-identical when a registry
request fails or the doc has no generated block, naming the server or the missing marker.

**Evidence:** `scripts/update-mcp-docs.mjs:381-391`, `scripts/update-mcp-docs.mjs:393-399`,
`scripts/update-mcp-docs.mjs:423-427`

#### Scenario: the registry fails for one server

- **GIVEN** a registry that answers one server and fails for another
- **WHEN** `pnpm mcp:docs` runs
- **THEN** it exits non-zero, names the server whose request failed, and the doc is
  byte-identical
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a registry failure leaves the doc byte-identical and exits non-zero"

#### Scenario: the doc has lost its markers

- **GIVEN** a `docs/mcp.md` with no generated block
- **WHEN** `node scripts/update-mcp-docs.mjs` runs as a process
- **THEN** it exits 1, names the missing marker, asks the registry nothing, and the doc is
  byte-identical
- **Test:** `scripts/update-mcp-docs.test.mjs` › "the command exits 1 and requests nothing when the doc has no generated block"

### Requirement: MCP-06 — The block lists what the catalog and .mcp.json hold

`pnpm verify:mcp-docs` SHALL fail when the servers, packages, capabilities, pinned versions or
commands of the generated block differ from those of the catalog plus .mcp.json; when .mcp.json
does not parse or has no `mcpServers` object; when a .mcp.json server named like a catalog server
does not run `node scripts/mcp/launch.mjs <its name>`; when a .mcp.json server that runs the
launcher gives it no catalog name first; and when an argument after the name is not a string. A
string after the name passes: the launcher appends it after the catalog's `serverArgs`, as
expo-mcp's `--dev-server-url <url>`.

**Evidence:** `scripts/verify-mcp-docs.constant.mjs:11-16`, `scripts/verify-mcp-docs.mjs:71-99`,
`scripts/verify-mcp-docs.mjs:150-174`, `scripts/mcp-docs.detect.mjs:251-286`,
`scripts/mcp-docs.detect.mjs:349-402`

#### Scenario: a server added to the catalog

- **GIVEN** a catalog server the block does not list
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the server and `pnpm mcp:docs`
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a catalog server missing from the block fails"

#### Scenario: a server removed from the catalog

- **GIVEN** a block row for a server neither the catalog nor .mcp.json lists
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the server
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a block server the catalog no longer has fails"

#### Scenario: a server only in .mcp.json

- **GIVEN** a .mcp.json server the block does not list
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the server
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json server missing from the block fails"

#### Scenario: a .mcp.json server the block already lists

- **GIVEN** a .mcp.json with an npm server and a local script, both listed by the block the
  updater wrote, under the capability `project`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it passes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json server the block lists passes, on npm or not"

#### Scenario: a catalog server of .mcp.json through the launcher

- **GIVEN** a .mcp.json whose `expo` and `next-devtools` run `node scripts/mcp/launch.mjs` with
  their own names, listed by the block
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it passes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json catalog server that runs the launcher passes"

#### Scenario: a catalog server of .mcp.json with its own args after the name

- **GIVEN** a .mcp.json whose `expo` runs the launcher with `expo`, then `--dev-server-url` and
  `${EXPO_DEV_SERVER_URL:-http://localhost:8081}`, listed by the block
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it passes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json catalog server that passes its own args after the name passes"

#### Scenario: a catalog server of .mcp.json outside the launcher

- **GIVEN** a .mcp.json whose `expo` runs `npx -y expo-mcp`, and whose `next-devtools` runs the
  launcher with the name `expo`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per server, naming each and the `node scripts/mcp/launch.mjs <name>` it
  owes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json catalog server that does not run the launcher is refused"

#### Scenario: a launcher entry with no catalog name, or an argument that is not a string

- **GIVEN** a .mcp.json server `bare` that runs the launcher with no name, `docs` that runs
  `node scripts/mcp/launch.mjs gone`, and `extra` that runs it with `expo` then the number `42`
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails once per server, naming each and what the launcher was given
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json launcher entry that names no catalog server is refused"

#### Scenario: a package or a capability changed

- **GIVEN** a catalog entry whose package, or whose capability, differs from its block row
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the server, the block's value and the catalog's
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a package that differs from the catalog fails"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a capability that differs from the catalog fails"

#### Scenario: a pin or a command changed

- **GIVEN** a catalog entry whose version differs from its block row, or a block row whose command
  is the direct `node node_modules/<package>/<entry>` written before the launcher
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the server, the block's value and the catalog's
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a block whose pinned version differs from the catalog fails"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a block whose command differs from the catalog fails"

#### Scenario: a .mcp.json the gate cannot read

- **GIVEN** a .mcp.json that is not JSON, or that has no `mcpServers` object
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming .mcp.json
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json that is not JSON is refused"
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json with no mcpServers object is refused"

#### Scenario: the gate as a process

- **GIVEN** a scratch tree whose catalog lists a server the block does not
- **WHEN** `node scripts/verify-mcp-docs.mjs --root <tree>` runs
- **THEN** it exits 1 and prints the server's name
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "the gate exits 1 and names the server the block is missing"

### Requirement: MCP-07 — The block is only what the updater wrote

`pnpm verify:mcp-docs` SHALL fail when the generated block differs from what the updater wrote:
a value or a line edited by hand, a digest that does not match the block's lines, or a marker that
is gone.

**Evidence:** `scripts/verify-mcp-docs.mjs:101-123`, `scripts/mcp-docs.detect.mjs:404-408`,
`scripts/mcp-docs.detect.mjs:449-456`

#### Scenario: a version typed by hand

- **GIVEN** a block whose version cell was changed by hand, its digest untouched
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, saying the block was edited by hand and that `pnpm mcp:docs` rewrites it
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a version edited by hand fails"

#### Scenario: a note typed inside the block

- **GIVEN** a block with a line added by hand between its markers
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, saying the block was edited by hand
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a line added by hand inside the block fails"

#### Scenario: a block the updater never wrote

- **GIVEN** a block whose end marker carries no digest, as the doc holds before its first run
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, saying `pnpm mcp:docs` never wrote it
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a block the updater never wrote fails"

#### Scenario: the markers are gone

- **GIVEN** a `docs/mcp.md` with no generated block
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it fails, naming the missing marker
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a doc without the generated block fails"

### Requirement: MCP-08 — The gate is offline and never judges a latest version

`pnpm verify:mcp-docs` SHALL decide from the repository's files alone: it makes no network
request, never judges whether a pin is the latest release, and passes whatever latest versions
the block records.

**Evidence:** `scripts/verify-mcp-docs.mjs:38-51`, `scripts/mcp-docs.constant.mjs:74`,
`scripts/mcp-docs.detect.mjs:504-505`

#### Scenario: an old version the updater wrote

- **GIVEN** a block the updater wrote with versions the registry has long replaced
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it passes
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a block the updater wrote passes, whatever versions it holds"

#### Scenario: a Windows checkout

- **GIVEN** a block the updater wrote, checked out with CRLF line endings
- **WHEN** `pnpm verify:mcp-docs` runs
- **THEN** it passes: the digest is taken over the lines, not their endings
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "a block checked out with CRLF line endings passes"

#### Scenario: no request leaves the gate

- **GIVEN** a `fetch` that records every call
- **WHEN** the gate reads and judges a tree
- **THEN** `fetch` was never called
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "the gate makes no network request"

#### Scenario: a green states what it judged

- **GIVEN** a scratch tree whose block the updater wrote
- **WHEN** `node scripts/verify-mcp-docs.mjs --root <tree>` runs
- **THEN** it exits 0 and prints how many servers it compared with how many rows
- **Test:** `scripts/verify-mcp-docs.test.mjs` › "the gate exits 0 over a block the updater wrote and states what it judged"

### Requirement: MCP-09 — A newer release is a planned pin bump

`pnpm mcp:docs` SHALL report, for each catalog server, the highest stable release of its pinned
major that the `latest` dist-tag covers and that was published at least 1,440 minutes before the
run, as `bump:` with the change of `version` and `entry` it plans; report a newer release of that
major still younger than 1,440 minutes as `waits:` with the time it becomes eligible; report a
newer major as `major:`, never as a bump; and never write the catalog.

**Evidence:** `scripts/update-mcp-docs.constant.mjs:42-48`, `scripts/update-mcp-docs.mjs:193-237`,
`scripts/update-mcp-docs.mjs:239-258`

#### Scenario: a release old enough to pin

- **GIVEN** a catalog that pins `0.3.0`, and a registry whose `latest` is `0.3.1`, published two
  days before the run, with another bin file
- **WHEN** `pnpm mcp:docs` runs
- **THEN** it prints the bump from `0.3.0` to `0.3.1` with the old and the new entry, the catalog
  is byte-identical, and no review path is printed
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a newer release is reported as a pin bump once it is 1,440 minutes old"

#### Scenario: a release younger than 1,440 minutes

- **GIVEN** a registry whose `latest`, `0.3.2`, was published an hour before the run, and whose
  `0.3.1` was published two days before it
- **WHEN** `pnpm mcp:docs` runs
- **THEN** it prints the bump to `0.3.1`, never to `0.3.2`, and says `0.3.2` waits until 1,440
  minutes after its publish time
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a release younger than 1,440 minutes waits"

#### Scenario: a new major

- **GIVEN** a catalog that pins `0.3.0`, and a registry whose `latest` is `1.0.0`, old enough
- **WHEN** `pnpm mcp:docs` runs
- **THEN** it prints `1.0.0` as a new major to bump by hand, and no bump line
- **Test:** `scripts/update-mcp-docs.test.mjs` › "a new major is never proposed as a bump"

#### Scenario: the registry document

- **GIVEN** a registry document with a `latest` dist-tag, the publish time of each version and
  each version's `bin`, as a string or as an object
- **WHEN** the updater's registry reader reads it
- **THEN** it returns the latest version with its publish time, and each release with its entry
- **Test:** `scripts/update-mcp-docs.test.mjs` › "the registry reader takes the latest dist-tag and each release's bin entry"

### Requirement: MCP-10 — A server starts only in a session of its area

`scripts/mcp/launch.mjs <name>` SHALL start the catalog server `<name>` when `ATL_MCP_AREA` is
unset or empty, or when that comma list (`web`, `mobile`, `web,mobile`, `none`) names the
server's area; otherwise it SHALL exit 0 at once, starting nothing and writing one line to stderr
that names the server, its area and the list. A word of the list that is neither `web`, `mobile`
nor `none` SHALL add one stderr line naming the unknown words and the valid ones, the gate
deciding as it would without it.

**Evidence:** `scripts/mcp/launch.mjs:98-118`, `scripts/mcp/launch.mjs:278-294`

#### Scenario: the gate as a function

- **GIVEN** a server of the area `web`, and `ATL_MCP_AREA` unset, empty, `web`, `web,mobile`,
  ` Web , mobile `, `mobile` and `none`
- **WHEN** the area gate reads each
- **THEN** it starts the server for the first five and holds it for `mobile` and `none`
- **Test:** `scripts/mcp/launch.test.mjs` › "the area gate starts a server when ATL_MCP_AREA is unset, empty or names its area, and holds it otherwise"

#### Scenario: unknown words and separators alone

- **GIVEN** `ATL_MCP_AREA` set to `desktop`, `we b` and `mobile;web`, then to `,`, ` ` and ` , `
- **WHEN** the area gate reads each, for a web server and then a mobile one
- **THEN** it holds the server for the first three and starts it for the last three
- **Test:** `scripts/mcp/launch.test.mjs` › "the area gate holds every server for a list of unknown words, and starts all for separators alone"

#### Scenario: an unknown word in the list

- **GIVEN** a catalog whose fixture server has the area `mobile`, and `ATL_MCP_AREA` set to
  `desktop,we b`, then to `Mobile,desktop`
- **WHEN** `node scripts/mcp/launch.mjs <name>` runs as a process for each
- **THEN** both exit 0 with a line naming the unknown words and `web, mobile and none`; the first
  also prints the line that holds the server and runs no entry, and the second starts it
- **Test:** `scripts/mcp/launch.test.mjs` › "an unknown area in ATL_MCP_AREA is named on stderr with the valid ones, and the gate decides as before"

#### Scenario: a server outside the session's area

- **GIVEN** a catalog whose fixture server has the area `mobile`, and `ATL_MCP_AREA=web`
- **WHEN** `node scripts/mcp/launch.mjs <name>` runs as a process
- **THEN** it exits 0, its stderr is one line naming the server, `mobile` and `web`, and the
  fixture entry never ran
- **Test:** `scripts/mcp/launch.test.mjs` › "a server outside ATL_MCP_AREA exits 0 at once with one line naming it and its area"

### Requirement: MCP-11 — The launcher runs the pinned entry in its own process

When it starts a server, `scripts/mcp/launch.mjs` SHALL set `process.argv` to
`[process.execPath, <absolute entry>, ...serverArgs, ...the arguments after the name]`, where the
entry is `<root>/node_modules/<package>/<entry>` of the catalog and the arguments after the name
are the ones the project's `.mcp.json` gives the launcher, and import that file in the same
process, never spawning another process for the server: the one child the launcher starts is the
bounded orphan sweep of MCP-15, which has ended before the import.

**Evidence:** `scripts/mcp/launch.mjs:121-125`, `scripts/mcp/launch.mjs:295-308`,
`scripts/mcp/launch.mjs:311-317`, `scripts/mcp-docs.detect.mjs:98-99`

#### Scenario: the fixture entry records what it ran with

- **GIVEN** a catalog whose fixture server has `serverArgs` `["mcp", "--stdio"]`, and an installed
  fixture entry that records its argv and its pid
- **WHEN** `node scripts/mcp/launch.mjs <name> --dev-server-url http://localhost:8081` runs as a
  process with `ATL_MCP_AREA` unset
- **THEN** the entry saw `[process.execPath, <its absolute path>, "mcp", "--stdio",
  "--dev-server-url", "http://localhost:8081"]`, its pid is the launcher's own, and the launcher
  exits 0
- **Test:** `scripts/mcp/launch.test.mjs` › "the launcher imports the pinned entry in its own process with the server's argv"

#### Scenario: every real catalog entry

- **GIVEN** the committed catalog
- **WHEN** the launcher resolves each server's entry against a root
- **THEN** each is an absolute path under `<root>/node_modules/<package>/`, ending in its `entry`
- **Test:** `scripts/mcp/launch.test.mjs` › "every catalog server resolves to its entry file inside its package"

#### Scenario: a real server starts

- **GIVEN** a project that installed a catalog server's pinned devDependency
- **WHEN** a client starts it through the launcher
- **THEN** the server answers over stdio
- **Test:** Not covered — the template installs none of the catalog servers, so no real start runs; a server whose entry starts only as the main module (`import.meta.main`, `require.main === module`) is not detected

### Requirement: MCP-12 — An unknown name or a missing entry names what to run

`scripts/mcp/launch.mjs <name>` SHALL exit 1, starting nothing, when `<name>` is not a valid
server of the catalog, naming it and `pnpm verify:mcp-docs`, and when its entry file is not
installed, naming the server, the missing path and `pnpm install`.

**Evidence:** `scripts/mcp/launch.constant.mjs:11`, `scripts/mcp/launch.mjs:269-277`,
`scripts/mcp/launch.mjs:295-304`

#### Scenario: an unknown name

- **GIVEN** the committed catalog
- **WHEN** `node scripts/mcp/launch.mjs no-such-server` runs as a process
- **THEN** it exits 1 and its stderr names `no-such-server` and `pnpm verify:mcp-docs`
- **Test:** `scripts/mcp/launch.test.mjs` › "an unknown server name exits 1, naming it and the command to run"

#### Scenario: an entry that is not installed

- **GIVEN** the committed catalog, in a checkout that installed none of its servers
- **WHEN** `node scripts/mcp/launch.mjs <name>` runs as a process for each catalog server, with
  `ATL_MCP_AREA` unset
- **THEN** each exits 1 and its stderr names the server, its entry path and `pnpm install`
- **Test:** `scripts/mcp/launch.test.mjs` › "a server whose entry is not installed exits 1, naming it and pnpm install"

### Requirement: MCP-13 — `--check` says whether the block is current, and writes nothing

`pnpm mcp:docs --check` SHALL ask the registry as the update does, write nothing, and exit 0 when
the block it would render equals the doc's, 2 when a run would rewrite it, and 1 on any failure
the update mode exits 1 for; a pin bump the registry makes possible leaves the block current,
since the updater never writes the catalog.

**Evidence:** `scripts/update-mcp-docs.constant.mjs:16`, `scripts/update-mcp-docs.mjs:430-458`, `scripts/update-mcp-docs.mjs:471-484`

#### Scenario: a block that is current

- **GIVEN** a block the updater wrote, and a registry that answers the same releases
- **WHEN** `pnpm mcp:docs --check` runs
- **THEN** it exits 0, says the doc is current, and the doc is byte-identical
- **Test:** `scripts/update-mcp-docs.test.mjs` › "--check over a current block exits 0 and writes nothing"

#### Scenario: a server released

- **GIVEN** a block that records an older latest release of one server
- **WHEN** `pnpm mcp:docs --check` runs
- **THEN** it exits 2, prints the server's line, its `bump:` line and that a run would rewrite the
  block, prints no
  `review:` line, and the doc is byte-identical, its modification time unchanged
- **Test:** `scripts/update-mcp-docs.test.mjs` › "--check over an out-of-date block exits 2 and writes nothing"

#### Scenario: the registry fails

- **GIVEN** a registry that fails for one server
- **WHEN** `pnpm mcp:docs --check` runs
- **THEN** it exits 1, names the server, and the doc is byte-identical
- **Test:** `scripts/update-mcp-docs.test.mjs` › "--check exits 1 and writes nothing when a registry request fails"

#### Scenario: the command as a process

- **GIVEN** a scratch tree whose block records an older latest release, and a stubbed registry
- **WHEN** `node scripts/update-mcp-docs.mjs --check` runs, then the same command without
  `--check`
- **THEN** the first exits 2 and leaves the doc as it was, the second exits 0 and rewrites it
- **Test:** `scripts/update-mcp-docs.test.mjs` › "the command exits 2 under --check and 0 without it over the same out-of-date doc"

### Requirement: MCP-14 — `--json` prints the run as one JSON document

`pnpm mcp:docs --json` SHALL print to stdout one JSON document and nothing else: the mode, the
status (`current`, `outdated`, `updated` or `failed`), one record per server with its package,
its pin, its latest release, the latest the block held before and its change, the `bump:`,
`waits:` and `major:` lines, the paths the run wrote or, under `--check`, would write, the
`review` paths and the problems; its exit code and what it writes are those of the same run without `--json`.

**Evidence:** `scripts/update-mcp-docs.mjs:347-356`, `scripts/update-mcp-docs.mjs:367-379`

#### Scenario: an update that writes

- **GIVEN** a block the updater wrote, and a catalog whose pin of one server moved to its newer
  latest release
- **WHEN** `pnpm mcp:docs --json` runs
- **THEN** it exits 0, rewrites the block, and stdout parses as one document whose status is
  `updated`, whose released server says what its latest was, and whose `review` holds that
  server's docs
- **Test:** `scripts/update-mcp-docs.test.mjs` › "--json prints the run as one JSON document"

#### Scenario: a check

- **GIVEN** a block that records an older latest release of one server
- **WHEN** `pnpm mcp:docs --check --json` runs, then again with a registry that fails
- **THEN** the first exits 2, the doc is byte-identical, and the document's mode is `check`, its
  status `outdated` and its `bumps` the server's bump; the second exits 1 with status `failed`
- **Test:** `scripts/update-mcp-docs.test.mjs` › "--json with --check prints the plan and writes nothing"

### Requirement: MCP-15 — The launcher sweeps orphans before a server starts

`scripts/mcp/launch.mjs` SHALL, once it has found the server, its area starts it and its entry is
installed, and before it imports that entry, run the reaper's command
`scripts/agent-harness/reaper/reap.mjs` with `--kill --quiet` through `runBounded` with a 5 s
bound, its stdout and stderr captured and dropped, at most once every 10 minutes per machine and
one launcher at a time. A stamp file `atl-mcp-launch-sweep.stamp` under the OS temp directory
holding a time less than 10 minutes old means no sweep. A lock file `atl-mcp-launch-sweep.lock`
beside it, taken through the reaper's `takeLock`, that another launcher holds means this one
starts its server with no sweep; it is taken over when its holder's pid has ended or it was taken
more than the bound plus 5 s ago, and a stamp found fresh once it is taken means no sweep. The
stamp is written when a sweep ends, whatever its exit, and the lock is released. A sweep that
fails, outlasts its bound or throws SHALL write one stderr line naming the server, which starts as
it would without it, and the sweep never writes to stdout, the server's MCP channel. A server the
launcher does not start (an unknown name, an area that holds it, an entry that is not installed)
sweeps nothing, and the launcher loads in a tree with no install: the lock and the bounded
runner, which import `@app/tooling`, are imported only when a sweep runs.

**Evidence:** `scripts/mcp/launch.constant.mjs:29-57`, `scripts/mcp/launch.mjs:135-222`,
`scripts/mcp/launch.mjs:224-250`, `scripts/mcp/launch.mjs:264`, `scripts/mcp/launch.mjs:305`,
`scripts/agent-harness/reaper/session-start.constant.mjs:27`

#### Scenario: a stale or missing stamp sweeps once

- **GIVEN** no stamp, then a stamp 11 minutes old, and a stand-in for the reaper's command that
  records its argv
- **WHEN** the launcher starts a server each time
- **THEN** the stand-in ran once each time with `--kill --quiet`, the stamp is fresh, the entry was
  imported after it, and nothing reached stdout or stderr
- **Test:** `scripts/mcp/launch.test.mjs` › "the launcher sweeps orphans once when its stamp is missing or stale"

#### Scenario: a fresh stamp sweeps nothing

- **GIVEN** a stamp 2 minutes old
- **WHEN** the launcher starts a server
- **THEN** the stand-in did not run, the stamp is unchanged and the entry was imported
- **Test:** `scripts/mcp/launch.test.mjs` › "a fresh sweep stamp starts the server with no sweep"

#### Scenario: a sweep that fails or hangs

- **GIVEN** a stand-in that throws, and one that never ends
- **WHEN** the launcher starts a server
- **THEN** each prints one stderr line naming the server, the entry was imported, within the 5 s
  bound and a slack for the one that hangs, and nothing reached stdout
- **Test:** `scripts/mcp/launch.test.mjs` › "a sweep that fails or outlasts its bound still starts the server, silent on stdout"

#### Scenario: two launchers start at once

- **GIVEN** no stamp, and two launcher processes started together over one temp directory, with a
  stand-in that records each run and waits a moment
- **WHEN** both start their servers
- **THEN** the stand-in ran once, both entries were imported, the stamp is fresh and no lock is
  left
- **Test:** `scripts/mcp/launch.test.mjs` › "two launchers starting together run one sweep"

#### Scenario: a lock its holder left

- **GIVEN** a lock whose pid has ended, one taken longer ago than the bound plus its margin, one
  taken inside it by a holder that runs, and one whose takeover finds a stamp another launcher
  just wrote
- **WHEN** the sweep runs with an injected runner each time
- **THEN** it takes the first two over, sweeps once each and releases them, leaves the third and
  sweeps nothing, and sweeps nothing for the fourth, releasing the lock it took
- **Test:** `scripts/mcp/launch.test.mjs` › "a sweep lock whose holder ended or that outlived its bound is taken over"

#### Scenario: a server that does not start, in a tree with no install

- **GIVEN** a tree with no `node_modules`, whose fixture server has the area `mobile`
- **WHEN** the launcher runs under `ATL_MCP_AREA=web`, then under `mobile`
- **THEN** the first exits 0 with the one line that holds the server, the second exits 1 naming
  `pnpm install`, and the stand-in never ran
- **Test:** `scripts/mcp/launch.test.mjs` › "in a tree with no node_modules a held server exits 0 and a server of the session names pnpm install"

#### Scenario: a real sweep

- **GIVEN** a machine with an orphaned MCP server
- **WHEN** a client starts a server through the launcher
- **THEN** the reaper ends the orphan before the server starts
- **Test:** Not covered — no test runs the real reaper in kill mode; every case replaces its command with a stand-in

### Requirement: MCP-16 — `pnpm mcp:measure` counts the machine's MCP servers and sessions

`pnpm mcp:measure` (`scripts/mcp/measure.mjs`) SHALL list the machine's processes through the
reaper's lister and read each command line with the reaper's `entryOf`; count a node process
whose script is `scripts/mcp/launch.mjs` in the group `launch:<the name after it>`, and one whose
script is a file under `node_modules/<package>/` of a catalog server's package in the group
`direct:<package>`, a package with `serverArgs` only when its arguments start with them; print
the lister that ran with the number of processes, one line `<group> <count> <MB>` per group sorted
by group, a `total` line, and a `sessions` line counting the processes named `claude`, `codex` or
`opencode` that are no Electron process (one with a `--type=` argument, or the parent of one);
change nothing; and exit 0 with the report, or 1 with one stderr line and no report when the list
cannot be read or holds no process. A catalog it cannot read is one stderr line, and launcher
servers are still counted.

**Evidence:** `scripts/mcp/measure.constant.mjs:3-38`, `scripts/mcp/measure.mjs:71-102`,
`scripts/mcp/measure.mjs:105-156`, `scripts/mcp/measure.mjs:160-217`, `scripts/mcp/measure.mjs:227-240`,
`package.json:48`

#### Scenario: a launcher server

- **GIVEN** node processes running the launcher from a Windows path, a quoted Windows path with a
  space, and a POSIX path
- **WHEN** each is grouped
- **THEN** each reads as `launch:<the name after the script>`
- **Test:** `scripts/mcp/measure.test.mjs` › "a launcher server is grouped by the name after launch.mjs, from a quoted Windows path and a POSIX path"

#### Scenario: a server run from node_modules

- **GIVEN** node processes running a file of a catalog package's folder, from a project's
  `node_modules` and from an npx cache
- **WHEN** each is grouped
- **THEN** each reads as `direct:<package>`
- **Test:** `scripts/mcp/measure.test.mjs` › "a server run straight from node_modules is grouped by its catalog package"

#### Scenario: a package with its own server arguments

- **GIVEN** shadcn run with `mcp`, and shadcn run with `add button`
- **WHEN** each is grouped
- **THEN** the first reads as `direct:shadcn` and the second as no MCP server
- **Test:** `scripts/mcp/measure.test.mjs` › "a package with serverArgs counts only when its arguments start with them (shadcn's mcp)"

#### Scenario: a process that only mentions one

- **GIVEN** a shell whose command line names the launcher, python running a catalog package's
  file, a node script that names the launcher as an argument, a vitest run that names a catalog
  package, and a test run of the launcher
- **WHEN** each is grouped
- **THEN** none is an MCP server
- **Test:** `scripts/mcp/measure.test.mjs` › "a process that only mentions the launcher or a package is no MCP server"

#### Scenario: the counts

- **GIVEN** two launcher servers of one name, one direct server and a build script, each with its
  memory
- **WHEN** they are measured
- **THEN** each group holds its count and bytes, sorted by group, and the total sums the groups
- **Test:** `scripts/mcp/measure.test.mjs` › "measure counts each group and its memory, and a total over every group"

#### Scenario: the sessions

- **GIVEN** two `claude`, one `codex.exe`, one `opencode`, a desktop app's `Claude.exe` with its
  `--type=renderer` helper, and a node process
- **WHEN** the sessions are counted
- **THEN** they read claude 2, codex 1 and opencode 1
- **Test:** `scripts/mcp/measure.test.mjs` › "sessions count claude, codex and opencode by name, leaving out an Electron app and its helpers"

#### Scenario: the report

- **GIVEN** a Windows listing with one launcher server and one session, then a POSIX listing with
  no MCP server
- **WHEN** the report runs over each
- **THEN** each exits 0, names its lister and prints its group lines, its total and its sessions,
  the second a zero total
- **Test:** `scripts/mcp/measure.test.mjs` › "the report names the Windows lister and prints one line per group, the total and the sessions"
- **Test:** `scripts/mcp/measure.test.mjs` › "the report names the POSIX lister, and a machine with no MCP server prints a zero total"

#### Scenario: a list that cannot be read

- **GIVEN** a lister that throws, and one that returns no process
- **WHEN** the report runs over each
- **THEN** each exits 1 with one stderr line naming why, and prints no report
- **Test:** `scripts/mcp/measure.test.mjs` › "a list that cannot be read exits 1 with one stderr line and no report"

#### Scenario: a catalog that cannot be read

- **GIVEN** no catalog text, and a launcher server in the listing
- **WHEN** the report runs
- **THEN** it exits 0, names the missing catalog on stderr and still counts the launcher server
- **Test:** `scripts/mcp/measure.test.mjs` › "an unreadable catalog is named on stderr and launcher servers are still counted"

#### Scenario: the command and its suite

- **GIVEN** the root `package.json`
- **WHEN** its scripts are read
- **THEN** `mcp:measure` runs `node scripts/mcp/measure.mjs`, and `mcp:launch:test`, a step of the
  gate, runs every suite of `scripts/mcp/`
- **Test:** `scripts/mcp/measure.test.mjs` › "mcp:measure is a script of the root package.json, and mcp:launch:test runs this suite"

#### Scenario: the real listing

- **GIVEN** a machine running MCP servers
- **WHEN** `pnpm mcp:measure` runs
- **THEN** it reports them
- **Test:** Not covered — every case reads an injected process table; no case lists the real machine

### Requirement: MCP-17 — The catalog's shared list holds npm pins and nothing else

The MCP catalog `.agents/contracts/mcp-servers.json` MAY hold a `shared` list, the servers a
machine's proxy serves once for every session. When it does, `pnpm verify:mcp-docs` SHALL refuse,
naming the entry: a `shared` that is not a list; an entry that is not an object; an entry without
a `name`, `package`, `version` or `entry`; an entry with any other field, so no URL, host or port
is ever committed; a name that is not lower-case words joined by hyphens, a package that is not
an npm name, a version that is not exact, and an entry that is not a `.js`, `.mjs` or `.cjs` file
inside its package; a name listed twice, a name a catalog server already has, and a package a
catalog server or an earlier shared pin already pins; and a `.mcp.json` server named like a shared pin, since a
project-scope entry overrides the user-level one of that name.

**Evidence:** `.agents/contracts/mcp-servers.json:61-74`, `scripts/mcp/shared.constant.mjs:37-46`,
`scripts/mcp/shared.mjs:73-148`, `scripts/mcp/shared.mjs:165-208`, `scripts/mcp-docs.constant.mjs:66-70`,
`scripts/mcp-docs.detect.mjs:117-132`, `scripts/update-mcp-docs.mjs:99-114`,
`scripts/verify-mcp-docs.mjs:160-162`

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
  catalog server's package; a name listed twice; and a second name pinning an earlier pin's package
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

**Evidence:** `scripts/mcp/shared.mjs:152-161`, `scripts/mcp-docs.detect.mjs:319`,
`scripts/mcp-docs.detect.mjs:346`, `scripts/update-mcp-docs.mjs:401-405`,
`scripts/verify-mcp-docs.mjs:163-172`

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

**Evidence:** `scripts/mcp/shared.constant.mjs:13-35`, `scripts/mcp/shared.mjs:216-241`,
`scripts/mcp/shared.mjs:243-277`, `scripts/mcp/shared.mjs:279-319`, `scripts/mcp/shared.mjs:329-343`,
`package.json:49`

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

- **GIVEN** no catalog, then a catalog whose shared pin has a `url`, then a `.mcp.json` server
  named like a shared pin, the last also with the command run as a process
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
