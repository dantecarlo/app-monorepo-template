# Delta: harness/mcp

> **Change:** `2026-12-03-mcp-sweep-and-measure`

## ADDED Requirements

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

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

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

## MODIFIED Requirements

### Requirement: MCP-11 — The launcher runs the pinned entry in its own process

When it starts a server, `scripts/mcp/launch.mjs` SHALL set `process.argv` to
`[process.execPath, <absolute entry>, ...serverArgs, ...the arguments after the name]`, where the
entry is `<root>/node_modules/<package>/<entry>` of the catalog and the arguments after the name
are the ones the project's `.mcp.json` gives the launcher, and import that file in the same
process, never spawning another process for the server: the one child the launcher starts is the
bounded orphan sweep of MCP-15, which has ended before the import.

**Evidence:** written at apply time, when the code exists.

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
