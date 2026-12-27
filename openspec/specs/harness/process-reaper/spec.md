# harness/process-reaper — living spec

> **Governs:** `.agents/contracts/process-reaper.json`, `scripts/agent-harness/reaper/contract.mjs`, `scripts/agent-harness/reaper/contract.constant.mjs`, `scripts/agent-harness/reaper/plan.mjs`, `scripts/agent-harness/reaper/plan.constant.mjs`, `scripts/agent-harness/reaper/platform.mjs`, `scripts/agent-harness/reaper/platform.constant.mjs`, `scripts/agent-harness/reaper/bounded-child.mjs`, `scripts/agent-harness/reaper/bounded-child.constant.mjs`, `scripts/agent-harness/reaper/lock.mjs`, `scripts/agent-harness/reaper/lock.constant.mjs`, `scripts/agent-harness/reaper/reap.mjs`, `scripts/agent-harness/reaper/reap.constant.mjs`, `scripts/agent-harness/reaper/session-start.mjs`, `scripts/agent-harness/reaper/session-start.constant.mjs`, `scripts/agent-harness/reaper/mcp-check.mjs`, `scripts/agent-harness/reaper/mcp-check.constant.mjs`
> **ID prefix:** `REAP`
> **Derived from:** `docs/harness.md`

<!-- region template-maintainer -->
> **Derived from:** `docs/INIT_AND_HARNESS_PLAN.md`

<!-- endregion template-maintainer -->
> **Verified against the code:** 2026-12-19 at `8e405e5f`

## Purpose

The process-reaper unit of the harness ends the orphaned process trees a dead session leaves
behind: on Windows a killed parent does not take its children with it, so the MCP servers (the
MCP launcher's among them), npx launchers, turbo, vitest workers, esbuild, tsc, jest workers and
`git-remote-https` of a crashed or restarted session, a stopped background shell or a stopped
`pnpm validate` run on (F74). It
owns the contract of the families it may end and the processes it spares, the pure core that
decides which trees to end from the process list as data, the platform adapter that lists and
ends them, `runBounded`, which ends a bounded child with its tree, the lock that keeps one
killing reaper at a time, the command behind `pnpm reap` and `pnpm reap:kill`, and the Claude
Code SessionStart hook that runs it at every session start, after naming the MCP servers whose
pinned entry is not installed. The hook projection that renders
`.agents/hooks.json` into `.claude/settings.json`, the worktree pruner whose fetch runs through
`runBounded`, and `signalProcessTree` (packages/tooling, TOOLING-12) are not part of this unit.

## Requirements

### Requirement: REAP-01 — One contract names every family the reaper may end

The reaper contract `.agents/contracts/process-reaper.json` SHALL hold the grace period and the
time bound in whole seconds, a non-empty list of families and an optional `spare` list, each
entry with a kebab-case `id` used once across both lists, a non-empty `what` and a non-empty
`match` list whose entries hold an `exe` pattern and may hold a `script` and an `args` pattern,
each compiling as a case-insensitive regular expression, a wrapper family also `wrapper: true`,
and no other key; the reaper refuses a contract that breaks this shape, naming the file and the
entry.

**Evidence:** `.agents/contracts/process-reaper.json:3-5`, `.agents/contracts/process-reaper.json:147-187`,
`scripts/agent-harness/reaper/contract.constant.mjs:3-17`, `scripts/agent-harness/reaper/contract.mjs:53-105`,
`scripts/agent-harness/reaper/contract.mjs:108-147`

#### Scenario: the committed contract

- **GIVEN** the committed `.agents/contracts/process-reaper.json`
- **WHEN** the reaper loads it
- **THEN** it holds the npx-launched MCP servers, the MCP server entrypoints, vitest, turbo,
  esbuild, tsc, jest, `git-remote-https` and the console wrappers, a 60 s grace and an 8 s bound
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "the committed contract lists every family the reaper may end"

#### Scenario: an unknown key

- **GIVEN** a contract whose family carries a key the schema does not name
- **WHEN** the reaper loads it
- **THEN** it throws, naming the file, the family and the key
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "a contract with an unknown key is refused, naming the file"

#### Scenario: a pattern that does not compile

- **GIVEN** a family whose `exe` pattern is `(`
- **WHEN** the reaper loads it
- **THEN** it throws, naming the file, the family and the pattern
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "a family whose pattern does not compile is refused, naming the family"

### Requirement: REAP-02 — An orphan is a process its parent no longer holds

The reaper SHALL read a process as an orphan when its parent pid names no listed process, or
names one that started after it (a pid reused); on POSIX also when its parent is pid 1 or the
user's subreaper (`systemd --user`, a WSL `/init`); a parent whose start time, or whose child's,
cannot be read holds its child. On POSIX every start time SHALL be read in UTC, `ps` running under
`TZ=UTC`, which a clock change does not move, so that a child started in the hour a clock falls
back never reads as older than its parent.

**Evidence:** `scripts/agent-harness/reaper/plan.constant.mjs:7`,
`scripts/agent-harness/reaper/plan.mjs:150-155`, `scripts/agent-harness/reaper/plan.mjs:178-186`,
`scripts/agent-harness/reaper/platform.mjs:63-91`

#### Scenario: a dead parent

- **GIVEN** a listing where an npx MCP launcher's parent pid names no process
- **WHEN** the reaper plans
- **THEN** the launcher is a candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphan of a family is a candidate with its whole tree"

#### Scenario: a live parent

- **GIVEN** a listing where the same launcher's parent is a live session
- **WHEN** the reaper plans
- **THEN** there is no candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a process whose parent is alive is no candidate"

#### Scenario: a reused parent pid

- **GIVEN** a listing where the launcher's parent pid names a process that started after it
- **WHEN** the reaper plans
- **THEN** the launcher is a candidate, and that newer process is not part of its tree
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a parent pid reused by a process that started after its child makes the child an orphan"

#### Scenario: reparented on POSIX

- **GIVEN** a POSIX listing with one family process under pid 1 and one under `systemd --user`
- **WHEN** the reaper plans
- **THEN** both are candidates
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "on POSIX a process under pid 1 or the user's subreaper is an orphan"

#### Scenario: the hour the clock falls back

- **GIVEN** a New York machine at 07:00 UTC on 2026-11-01, where a session started at 05:50 UTC,
  the first 01:50, and its MCP server at 06:10 UTC, the second 01:10
- **WHEN** the reaper lists and plans
- **THEN** each start time reads at its UTC time, the session holds its server, and there is no
  candidate
- **Test:** `scripts/agent-harness/reaper/clock-change.test.mjs` › "in the hour the clock falls back, a live child never reads as older than its parent"

### Requirement: REAP-03 — Only an orphan of a family is ended, by its executable and script

The reaper SHALL match a family against a process's entry alone: its own executable path and,
for an interpreter (node, python), the script it runs, its first argument that is not a flag
(`-m <module>` for python), with the arguments after it; never against text anywhere else in its
command line. Inline code is no script, whether its flag takes the code as the next argument
(`-c`, `-e`, `-p`, `--eval`, `--print`) or carries it attached (`--eval=<code>`, `--print=<code>`,
`-c<code>`, `-e<code>`, `-p<code>`), so an argument after it matches no family. It SHALL end an
orphan whose entry matches a family that is not a wrapper, together with every process descended
from it, and never an orphan outside every family. The families are one-shot runs: `turbo run dev`
or `start`, the turbo daemon, `vitest` without `run`, `tsc --watch`, tsserver and the dev servers
(`next dev`, `expo start`, metro) match none. A node process in watch mode, one whose flags before
its script name `--watch`, `--watch=<value>`, `--watch-path <path>` or `--watch-path=<path>`, SHALL
match no family, a wrapper included, `--watch-path` taking the next argument as its value; a flag
that only starts like one, `--watch-preserve-output` among them, starts no watch mode and is
skipped like any other flag; a candidate tree that holds a process in watch mode SHALL be kept,
with its reason.

**Evidence:** `.agents/contracts/process-reaper.json:5-146`, `scripts/agent-harness/reaper/plan.constant.mjs:15-47`, `scripts/agent-harness/reaper/plan.mjs:53-151`, `scripts/agent-harness/reaper/plan.mjs:194-206`, `scripts/agent-harness/reaper/plan.mjs:251`, `scripts/agent-harness/reaper/plan.mjs:267-318`

#### Scenario: the whole tree goes

- **GIVEN** an orphaned npx launcher with a shell and a server below it
- **WHEN** the reaper plans
- **THEN** the candidate holds the three pids, its family and the sum of their memory
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphan of a family is a candidate with its whole tree"

#### Scenario: unknown names

- **GIVEN** orphans named `slack.exe`, `sh.exe` and an orphaned `pnpm`
- **WHEN** the reaper plans
- **THEN** none is a candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphan outside every family is never touched"

#### Scenario: text in the arguments

- **GIVEN** orphans `Code.exe D:\repos\vitest\src`, `npx tsx watch src/mcp/server.ts`,
  `node D:\Dev\context7-mcp-fork\server.js` and a script whose arguments name turbo and vitest
- **WHEN** the reaper plans
- **THEN** none is a candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a family is matched by the executable and its script, never by text in the arguments"

#### Scenario: inline code with its value attached

- **GIVEN** orphans `node --eval=<code>`, `node --print=<code>`, `node -e<code>`, `node -p<code>`
  and `python -c<code>`, each followed by a vitest script
- **WHEN** the reaper plans
- **THEN** none is a candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "inline code with its value attached is no script, so an argument after it matches no family"

#### Scenario: persistent and watch work

- **GIVEN** orphaned `turbo run dev`, `turbo run start`, the turbo daemon, `vitest --watch`, a bare
  `vitest`, `tsc --watch`, `tsc -w`, tsserver, `next dev`, `expo start`, metro,
  `esbuild --watch --serve`, and a tsc and a vitest run that node runs with `--watch`,
  `--watch=true`, `--watch-path <path>` or `--watch-path=<path>`, beside one-shot runs of each
  family
- **WHEN** the reaper plans
- **THEN** only the one-shot runs are candidates
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "persistent and watch work is never a candidate, one-shot runs are"

#### Scenario: a flag that only starts like a watch flag

- **GIVEN** an orphaned vitest run that node runs with `--watch-preserve-output` before its script
- **WHEN** the reaper plans
- **THEN** it is a candidate of the vitest family
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a flag that only starts like --watch is no watch mode, so the run it belongs to is ended"

#### Scenario: a tree that holds a process in watch mode

- **GIVEN** an orphaned turbo run whose child is `node --watch-path src server.js`, and an
  orphaned `cmd.exe` that wraps `node --watch` of a tsc
- **WHEN** the reaper plans
- **THEN** there is no candidate, and the turbo tree is kept with the reason that a process in it
  runs in watch mode
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a tree that holds a node process in watch mode is kept, with its reason"

#### Scenario: the entry of a process

- **GIVEN** a node command line with flags, a flag that takes a value and a `.bin/..` script path
- **WHEN** the reaper reads its entry
- **THEN** the flags before the script are skipped, the script path is normalised, and inline
  code, with its value separate or attached, is no script
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "the entry of a process is its executable and its script, the flags before it skipped"

#### Scenario: the entry of a process in watch mode

- **GIVEN** node command lines with `--watch`, `--watch=true`, `--watch-path <path>` and
  `--watch-path=<path>` before a tsc script, and one with `--watch` after its script
- **WHEN** the reaper reads each entry
- **THEN** the first four read as watch mode with the tsc script, `--watch-path` taking the next
  argument as its value, and the last does not
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "a node process in watch mode reads as watch mode, and --watch-path takes the next argument as its value"

#### Scenario: the entry of a process with a flag that only starts like a watch flag

- **GIVEN** a node command line with `--watch-preserve-output` before a tsc script
- **WHEN** the reaper reads its entry
- **THEN** it reads as no watch mode, with the tsc script
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "a node flag that only starts with --watch is skipped, and reads as no watch mode"

### Requirement: REAP-04 — A wrapper goes only with the one process it wraps

The reaper SHALL read a process whose entry matches a wrapper family (`cmd.exe`, `conhost.exe`,
powershell, pwsh, the npx launcher, `npm exec`, and the POSIX `sh`, `bash`, `dash`, `zsh`, `env`
and `timeout`) only by what it wraps: an orphaned wrapper is a candidate when, its childless
wrappers aside, it has exactly one child and that child matches a family or is such a wrapper
itself, and nothing in its own command line ever makes it one.

**Evidence:** `.agents/contracts/process-reaper.json:126-145`,
`scripts/agent-harness/reaper/plan.mjs:188-193`, `scripts/agent-harness/reaper/plan.mjs:204-220`

#### Scenario: the wrapper of an npx server

- **GIVEN** an orphaned `cmd.exe` whose children are a `conhost.exe` and an npx launcher
- **WHEN** the reaper plans
- **THEN** the `cmd.exe` is a candidate of the npx family, via `cmd.exe`, with its tree
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a wrapper whose only child is reapable is a candidate, its console aside"

#### Scenario: a wrapper of something else

- **GIVEN** an orphaned `cmd.exe` that mentions `npx` and wraps a process outside the families
- **WHEN** the reaper plans
- **THEN** there is no candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a wrapper with a child outside the families is never touched"

#### Scenario: a reparented POSIX shell

- **GIVEN** a POSIX `sh -c vitest run` under pid 1 whose only child is that vitest run
- **WHEN** the reaper plans
- **THEN** the shell is a candidate of the vitest family, via `sh`, with the run
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "on POSIX a reparented shell that wraps one reapable run goes with it"

#### Scenario: the wrapper family

- **GIVEN** the committed wrapper family
- **WHEN** it is matched against consoles, POSIX shells, the npx launcher, a Git for Windows
  `sh.exe` and an app
- **THEN** it matches the first three only
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "the wrapper family matches the consoles, the POSIX shells and the npx launcher"

### Requirement: REAP-05 — Its own ancestry, a spared process and a young process are never touched

The reaper SHALL keep, with its reason, a candidate tree that holds the reaper itself or any of
its ancestors, one that holds a process an entry of the contract's spare list matches, naming
that entry, and one that holds a process younger than the contract's grace period or of an
unreadable age. The spare list names the shared MCP proxy however it is launched (the
`mcp-proxy` executable, `python -m mcp_proxy`, a node `mcp-proxy` script), every Git for Windows
(MSYS) process, whose runtime reports a parent already gone while it works, and tmux and screen;
no spared process is ever a candidate itself.

**Evidence:** `.agents/contracts/process-reaper.json:147-187`,
`scripts/agent-harness/reaper/plan.constant.mjs:49-55`, `scripts/agent-harness/reaper/plan.mjs:140-145`,
`scripts/agent-harness/reaper/plan.mjs:233-256`

#### Scenario: its own ancestry

- **GIVEN** an orphaned turbo run that is an ancestor of the reaper's own process
- **WHEN** the reaper plans
- **THEN** that tree is kept, with the reason that it holds the reaper's ancestry
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a tree that holds the reaper's own ancestry is kept"

#### Scenario: a daemon detached by design

- **GIVEN** an orphaned `mcp-proxy.exe`, a turbo run whose tree holds `python -m mcp_proxy`, and a
  turbo run whose tree holds a Git for Windows `sh.exe`
- **WHEN** the reaper plans
- **THEN** there is no candidate, and both turbo trees are kept, naming `mcp-proxy` and
  `msys-runtime`
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a tree that holds a process the contract spares is kept"

#### Scenario: a live Git for Windows shell

- **GIVEN** a Git for Windows `sh.exe` whose parent is gone, running `pnpm turbo run dev` above a
  `next dev`
- **WHEN** the reaper plans
- **THEN** there is no candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a live MSYS shell that runs pnpm turbo run dev is never a candidate, whatever its text"

#### Scenario: the spare list

- **GIVEN** the committed contract
- **WHEN** the proxy is launched as an executable, through python, through `python -m` and through
  node
- **THEN** each is spared as `mcp-proxy`, and an MCP server it hosts is not
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "the committed contract spares the shared MCP proxy, detached by design"

#### Scenario: Git for Windows and the multiplexers

- **GIVEN** `sh.exe`, `bash.exe`, `timeout.exe` and `env.exe` of Git for Windows, tmux and screen
- **WHEN** the spare list is matched against each
- **THEN** each is spared as `msys-runtime` or `terminal-multiplexer`
- **Test:** `scripts/agent-harness/reaper/contract.test.mjs` › "the committed contract spares Git for Windows processes and terminal multiplexers"

#### Scenario: the grace period

- **GIVEN** an orphaned launcher whose server started 30 s ago, under a 60 s grace
- **WHEN** the reaper plans
- **THEN** that tree is kept, with the reason that it is younger than the grace
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a tree with a process younger than the grace period is kept"

### Requirement: REAP-06 — A dry run by default, and the kill only when asked

`pnpm reap` SHALL be a dry run that prints one line per candidate (its pid, family, the wrapper
it came through, age, process count and MB), one `kept` line per kept tree with its reason, and a
total line, and ends nothing; `--kill` ends each candidate tree and prints what it ended;
`--quiet` prints only the total line; `--json` prints the plan, with the trees kept and why; an
unknown option exits 1.

**Evidence:** `scripts/agent-harness/reaper/reap.mjs:57-68`,
`scripts/agent-harness/reaper/reap.mjs:98-139`, `scripts/agent-harness/reaper/reap.mjs:141-193`

#### Scenario: the dry run

- **GIVEN** a listing with two candidate trees and one kept tree
- **WHEN** the reaper runs with no option
- **THEN** it prints both, then the kept tree's line, then the total MB, ends nothing and exits 0
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a dry run prints each candidate with its family, age and MB, then the total, and ends nothing"

#### Scenario: the kill

- **GIVEN** the same listing
- **WHEN** the reaper runs with `--kill`
- **THEN** it ends both trees, prints them as ended and exits 0
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "--kill ends every candidate tree and prints what it ended"

#### Scenario: quiet and JSON

- **GIVEN** the same listing
- **WHEN** the reaper runs with `--quiet`, then with `--json`
- **THEN** the first prints the total line alone, and the second the plan as JSON
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "--quiet prints only the total and --json the plan"

### Requirement: REAP-07 — A tree ends the way its platform ends one

The reaper SHALL list processes with `Get-CimInstance Win32_Process` through `powershell` on
Windows and `ps -eo pid=,ppid=,lstart=,rss=,args=` under `LC_ALL=C` and `TZ=UTC` on POSIX,
reading each POSIX start time as the UTC time its `lstart` names (`Wed Nov 25 12:03:39 2026`), so
that it is the same in every listing and never repeats when a clock falls back, and one that does
not parse as unreadable; that one start time gives a process its age, its order against its parent
and its identity. It SHALL end a tree with `taskkill /PID <pid> /T /F` on Windows, pid by pid
without `/T` when an older process names a pid of the tree as its parent, and on POSIX with SIGTERM
to every pid of the tree, then, after 2 s, a second listing and SIGKILL only to each pid still
listed with the start time the plan read; when that listing fails, returns no process or the bound
has run out, it SHALL send no SIGKILL and report each tree it signalled as not ended, with the
reason. That `/F` is the one `taskkill` force the repository permits: the LAW "A check is never
forced or skipped" registers `taskkill /T /F` and `taskkill /F /PID …` in
`scripts/agent-harness/reaper/**` as its one exception, since on Windows a taskkill without `/F`
only asks a console process to close, and the reaper ends only trees it has verified.

**Evidence:** `AGENTS.md:367-377`, `scripts/agent-harness/reaper/platform.constant.mjs:12-52`, `scripts/agent-harness/reaper/platform.mjs:40-92`,
`scripts/agent-harness/reaper/platform.mjs:63-91`,
`scripts/agent-harness/reaper/platform.mjs:101-160`,
`scripts/agent-harness/reaper/platform.mjs:174-247`

#### Scenario: Windows

- **GIVEN** an injected spawn that answers the CIM listing
- **WHEN** the reaper ends a candidate
- **THEN** it ran `taskkill /PID <root> /T /F`
- **Test:** `scripts/agent-harness/reaper/platform.test.mjs` › "on Windows the listing is read from Get-CimInstance and a tree ends with taskkill /T /F"

#### Scenario: a pid an older process names as its parent

- **GIVEN** a tree whose root pid an older, unrelated process names as its parent
- **WHEN** the reaper ends it on Windows
- **THEN** it runs `taskkill /F` with one `/PID` per pid of the tree and no `/T`
- **Test:** `scripts/agent-harness/reaper/platform.test.mjs` › "on Windows a tree whose pid an older process names as its parent is ended pid by pid"

#### Scenario: the POSIX listing

- **GIVEN** an injected spawn that answers fixed `ps` lines, one of them with a day of the month
  padded by a space and one whose `lstart` does not parse
- **WHEN** the reaper lists the processes twice
- **THEN** `ps` ran with `lstart` under `LC_ALL=C`, each start time is the UTC time its `lstart`
  names, the same in both listings, and the unparsed one is null
- **Test:** `scripts/agent-harness/reaper/platform.test.mjs` › "on POSIX the listing is read from ps under LC_ALL=C, each start time from its lstart read as UTC"

#### Scenario: ps runs in UTC

- **GIVEN** an injected spawn that records the environment of each command
- **WHEN** the reaper lists the processes on POSIX, then on Windows
- **THEN** `ps` ran with `TZ=UTC` and `LC_ALL=C`, and powershell under its own environment
- **Test:** `scripts/agent-harness/reaper/platform.test.mjs` › "on POSIX ps runs with TZ=UTC in its env, so every lstart it prints is UTC"

#### Scenario: POSIX

- **GIVEN** a tree whose one pid survives its SIGTERM and whose other pid a newer process has
  taken by the SIGKILL check
- **WHEN** the reaper ends it
- **THEN** every pid got SIGTERM, and after 2 s and a second listing only the survivor whose
  start time held got SIGKILL
- **Test:** `scripts/agent-harness/reaper/platform.test.mjs` › "on POSIX a tree gets SIGTERM, then after 2 s SIGKILL only to each pid still listed with its start time"

#### Scenario: the SIGKILL check cannot run

- **GIVEN** a tree that got its SIGTERM, then a second listing that fails, and then a bound that
  has run out by the check
- **WHEN** the reaper ends it
- **THEN** it sends no SIGKILL and reports the tree as not ended, with the reason
- **Test:** `scripts/agent-harness/reaper/platform.test.mjs` › "on POSIX no SIGKILL is sent when the listing before it fails or the bound has run out"

#### Scenario: a second listing that returns no process

- **GIVEN** a tree that got its SIGTERM, then a second listing that parses to no process
- **WHEN** the reaper ends it
- **THEN** it sends no SIGKILL and reports the tree as not ended, since the second listing returned
  no process
- **Test:** `scripts/agent-harness/reaper/platform.test.mjs` › "on POSIX a listing before SIGKILL that returns no process reports the tree as not ended"

### Requirement: REAP-08 — The reaper ends within its bound, and says how it ended

The reaper SHALL exit 0 when it finished, with or without ends, and 1 on a failure (a listing
that fails, a tree it could not end, an unknown option); it SHALL end within the contract's time
bound, and a run that reaches the bound ends no tree it had not already decided on, says so and
exits 1.

**Evidence:** `scripts/agent-harness/reaper/reap.mjs:195-199`,
`scripts/agent-harness/reaper/reap.mjs:291-362`, `scripts/agent-harness/reaper/reap.mjs:403-409`

#### Scenario: a listing that never answers

- **GIVEN** a listing command that never finishes, under a short bound
- **WHEN** the reaper runs with `--kill`
- **THEN** it ends nothing, prints that the bound ran out and exits 1
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a listing that outlasts the bound ends nothing and exits 1"

#### Scenario: the bound runs out between two trees

- **GIVEN** two candidate trees and a clock that passes the bound after the first is ended
- **WHEN** the reaper runs with `--kill`
- **THEN** the second tree is left, the run says so and exits 1
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "the bound running out between two trees leaves the rest and exits 1"

#### Scenario: a listing that fails

- **GIVEN** a listing command that exits 1
- **WHEN** the reaper runs
- **THEN** it prints the command's failure and exits 1
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a listing that fails exits 1, naming the command"

### Requirement: REAP-09 — Every session start runs the reaper, and never fails for it

`.agents/hooks.json` SHALL hold a `SessionStart` hook, with no matcher and a 15 s timeout, that
runs `scripts/agent-harness/reaper/session-start.mjs`, which runs the reaper with `--kill` and
`--quiet` within its bound and exits 0 whatever happens, printing one line to stderr when the
reaper throws, fails or outlasts its bound, a hung reaper included; the hook projection renders
a `SessionStart` hook without a matcher into `.claude/settings.json`, and still refuses a
`PreToolUse` hook with no matcher as `missing matcher`.

**Evidence:** `.agents/hooks.json:32-37`, `.claude/settings.json:27-37`,
`scripts/agent-harness/hooks-projection.constant.mjs:20-49`, `scripts/agent-harness/hooks-projection.mjs:65-138`, `scripts/agent-harness/reaper/session-start.mjs:41-154`

#### Scenario: the committed hook

- **GIVEN** the committed `.agents/hooks.json`
- **WHEN** the projection renders `.claude/settings.json`
- **THEN** its `SessionStart` list runs the session-start script with a 15 s timeout and no matcher
- **Test:** `scripts/agent-harness/hooks-projection.test.mjs` › "the committed hook source renders the reaper at session start, with no matcher"

#### Scenario: a PreToolUse hook with no matcher

- **GIVEN** a `PreToolUse` hook with no matcher, then one with no matcher and no name
- **WHEN** the projection reads the source
- **THEN** it refuses them as `hooks[0]: missing matcher` and `hooks[0]: missing matcher, name`
- **Test:** `scripts/agent-harness/hooks-projection.test.mjs` › "a PreToolUse hook with no matcher is refused as missing it, in the words it always used"

#### Scenario: the hook runs the reaper

- **GIVEN** an injected spawn answering a listing with one candidate
- **WHEN** the session-start script runs
- **THEN** it listed twice, ended that tree, printed the total line alone and returned 0
- **Test:** `scripts/agent-harness/reaper/session-start.test.mjs` › "the session hook runs the reaper in kill mode, quiet, against the real core"

#### Scenario: the reaper fails

- **GIVEN** a reaper that throws, one that exits 1 and one that never ends
- **WHEN** the session-start script runs each
- **THEN** each prints one stderr line and returns 0
- **Test:** `scripts/agent-harness/reaper/session-start.test.mjs` › "a reaper that throws, fails or hangs prints one line to stderr and the hook exits 0"

#### Scenario: a hung reaper in a process of its own

- **GIVEN** a process that runs the hook over a reaper whose promise never settles
- **WHEN** the bound passes
- **THEN** the process prints its one line and exits 0, never Node's unsettled-await exit 13
- **Test:** `scripts/agent-harness/reaper/session-start.test.mjs` › "a hung reaper still lets the hook process exit 0 with its one line"

### Requirement: REAP-10 — A child is stopped at its bound, with its tree on Windows

`runBounded` SHALL run a command with a time bound and, at the bound, stop the child with
`signalProcessTree`, release its pipes and read as timed out. On Windows the stop SHALL end the
child's whole tree (`taskkill /T /F`). On POSIX it SHALL signal the child alone, which is spawned
without `detached` so that a terminal and a Ctrl-C still reach it, so a process it started may
outlive it. The worktree pruner runs its fetch and its install through it
(PRUNE-02 and PRUNE-10 of harness/worktree-pruner).

**Evidence:** `scripts/agent-harness/reaper/bounded-child.mjs:27-75`

#### Scenario: the bound

- **GIVEN** an injected child that never ends
- **WHEN** `runBounded` reaches its bound
- **THEN** it asked for the child's tree to end and returned timed out
- **Test:** `scripts/agent-harness/reaper/bounded-child.test.mjs` › "a child that outlasts its bound has its tree ended and reads as timed out"

#### Scenario: a real tree on Windows

- **GIVEN** a node child that starts a node grandchild and waits
- **WHEN** `runBounded` reaches its bound on Windows
- **THEN** both the child and the grandchild have ended
- **Test:** `scripts/agent-harness/reaper/bounded-child.test.mjs` › "a real child stopped at its bound takes the process it started with it on Windows, and ends alone on POSIX"

#### Scenario: a real tree on POSIX

- **GIVEN** a node child that starts a node grandchild and waits
- **WHEN** `runBounded` reaches its bound on POSIX
- **THEN** the child has ended and the grandchild still runs
- **Test:** `scripts/agent-harness/reaper/bounded-child.test.mjs` › "a real child stopped at its bound takes the process it started with it on Windows, and ends alone on POSIX"

### Requirement: REAP-11 — One killing reaper at a time

A reaper run with `--kill` SHALL first create its lock file under the OS temp directory
exclusively, holding its pid on the first line and a token unique to that acquisition on the
second, and exit 0 at once, ending nothing and saying so, when another reaper holds it; a lock
gone by the time the run reads it SHALL be created again, never taken over. A lock SHALL be taken
over only when its holder has ended, that is when no process runs with the pid its first line
names (`process.kill(pid, 0)` answers ESRCH), or when it is older than one hour: a holder that
still runs keeps its lock however long its run stalls, and a pid the run may not signal, or a lock
that names none, reads as running. A takeover SHALL run under an exclusive guard file beside the
lock, read the same way: the run that creates the guard checks the lock can still be taken over
and removes it only while it still holds the bytes the run read, so that two runs never both take
it. A guard whose holder has ended, or that is older than one hour, left by a reaper that died
holding it, SHALL be removed by the run that finds it only while it still holds what that run
read, and that run takes nothing. The run SHALL release its lock however it ends, removing it only
while it still holds its own token, and a dry run takes none. Every removal goes through
`removePath` (`@app/tooling/remove-path`), which counts a path already gone (ENOENT) as removed and
rethrows every other failure, never through `rmSync`'s `force: true`. A lock file that cannot be
created because another run is deleting it (`EPERM`, on Windows) reads as held, so the run exits 0 as
it does for any held lock. A lock or a guard whose read fails with `EPERM` or `EACCES`, as a file
another run is deleting or whose permissions deny the read answers, SHALL read as one whose holder
runs, as a lock that names no pid does: it is held while it is younger than an hour, and taken over
after, under the guard, by removing it; a removal that fails is raised. One whose age cannot be read
either reads as held. When the lock is held, a `--kill` run SHALL judge a lock older than the
reaper's bound (`boundSeconds`) by its holder's identity: it lists the processes once, and when no
process runs with the pid the lock names, or the one that does started after the lock was written,
its holder ended, and the run takes the lock over, treating only that lock's bytes as ended; a lock
younger than the bound is held without a listing. Whether a holder runs is injected
(`holderRunning`), as `fs`, `now` and `token` are.

**Evidence:** `scripts/agent-harness/reaper/lock.constant.mjs:1-22`, `scripts/agent-harness/reaper/lock.mjs:50-215`, `scripts/agent-harness/reaper/reap.mjs:279-308`, `scripts/agent-harness/reaper/reap.mjs:316-392`, `packages/tooling/src/remove-path.mjs:22-28`

#### Scenario: the lock is held

- **GIVEN** a lock file another reaper wrote a moment ago
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it spawns nothing, prints that another reaper holds the lock and exits 0
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a second reaper finds the lock and exits 0 at once, ending nothing"

#### Scenario: a lock whose holder ended

- **GIVEN** a lock file whose first line names a pid no process runs with
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it takes the lock, ends the trees and removes the lock
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose holder has ended is a reaper that died, and is taken over"

#### Scenario: a holder that stalls

- **GIVEN** a lock written 31 s ago whose holder still runs
- **WHEN** a run takes the lock
- **THEN** it takes nothing, and the lock stays
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock whose holder still runs is not taken over before an hour, however long its run stalls"

#### Scenario: a lock held for over an hour

- **GIVEN** a lock written 61 minutes ago whose pid a process runs with
- **WHEN** a run takes the lock
- **THEN** it takes the lock over
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock held for over an hour is taken over even when a process holds its pid"

#### Scenario: reading whether a holder runs

- **GIVEN** a lock naming this process's pid, one naming a pid that ended, one naming a pid the
  run may not signal and one naming none
- **WHEN** the lock reads whether each holder runs
- **THEN** the first, third and last read as running and the second as ended
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a holder is read as running from the pid its lock names, and a lock without one as running"

#### Scenario: two runs find the same lock

- **GIVEN** a lock whose holder ended, and a second run that takes it over after the first run read
  its holder as ended
- **WHEN** the first run goes on
- **THEN** it takes nothing, and the lock still holds the second run's token
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "two runs that find the same lock's holder ended never both take it"

#### Scenario: a lock released during a takeover

- **GIVEN** a held lock its owner releases right after a run found it, and another run that
  creates a fresh lock while that run goes on
- **WHEN** the first run finishes
- **THEN** at most one of the two holds the lock
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock released and re-created during a takeover is never held twice"

#### Scenario: the release after a takeover

- **GIVEN** a run whose lock a later run took over after an hour
- **WHEN** the first run releases its lock
- **THEN** the later run's lock stays, and the later run's own release removes it
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a release leaves a lock a later run took over"

#### Scenario: a guard left by a reaper that died

- **GIVEN** a lock and a guard whose holders ended
- **WHEN** a run finds them, and then another run comes
- **THEN** the first removes the guard and takes nothing, and the next one takes the lock
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a guard left by a reaper that died is removed, and the next run takes the lock"

#### Scenario: a guard whose holder runs

- **GIVEN** a lock whose holder ended and a guard whose holder runs
- **WHEN** a run takes the lock
- **THEN** it takes nothing, and the lock and the guard stay
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a run that finds a takeover under way by a holder that runs takes nothing and leaves the lock"

#### Scenario: a guard replaced

- **GIVEN** a guard whose holder ended that another run replaces with its own after this run read
  it
- **WHEN** this run goes on
- **THEN** the other run's guard stays, and this run takes nothing
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a guard whose holder ended is removed only while it holds what the run read"

#### Scenario: two real processes

- **GIVEN** a process that holds the lock until it is told to release, a lock made older than an
  hour, and a second process that takes it over
- **WHEN** the first process releases
- **THEN** the lock still holds the second process's token
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a reaper process that releases late leaves the lock another process took over"

#### Scenario: a removal that fails for another reason than a missing file

- **GIVEN** a lock the run holds and a removal that fails with a code other than ENOENT
- **WHEN** the run releases it
- **THEN** the failure is raised, not swallowed
- **Test:** Not covered — `removePath` itself is tested in packages/tooling, but no reaper test makes
  the lock's removal fail

#### Scenario: a lock file another run is deleting

- **GIVEN** a lock file whose open fails with `EPERM` because another run is deleting it, and one
  whose open fails with `EACCES`
- **WHEN** a run takes the lock
- **THEN** the first reads as held and takes nothing, and the second is raised, not swallowed
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock file another run is deleting reads as held, not as a failure"

#### Scenario: a dry run

- **GIVEN** a lock file another reaper holds
- **WHEN** the reaper runs as a dry run
- **THEN** it reports its plan as usual
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a dry run takes no lock"

#### Scenario: an unreadable lock

- **GIVEN** a lock file whose read fails with `EPERM`, and one whose read fails with `EACCES`,
  each written a moment ago, and the same two written over an hour ago
- **WHEN** a run takes the lock
- **THEN** it takes nothing from the two recent ones and raises nothing, and it takes the two old
  ones over
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "an unreadable lock reads as held for an hour, and is taken over after"

#### Scenario: an unreadable guard

- **GIVEN** a lock whose holder ended and a guard whose read fails, written over an hour ago
- **WHEN** a run finds them, and then another run comes
- **THEN** the first removes the guard and takes nothing, and the next one takes the lock
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "an unreadable guard older than an hour is removed, and the next run takes the lock"

#### Scenario: a pid reused by a process that started after the lock

- **GIVEN** a lock older than the reaper's bound whose pid a process runs with, which the listing
  shows started after the lock was written
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it takes the lock over, ends the trees and removes the lock
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose pid now names a process that started after it is taken over"

#### Scenario: a holder that still runs past the bound

- **GIVEN** a lock older than the reaper's bound whose pid names the process that started before
  the lock was written
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it lists the processes once, ends nothing and exits 0, and the lock stays
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose holder still runs past the bound stays held"

### Requirement: REAP-12 — Each candidate is read again right before its kill

A reaper run with `--kill` SHALL list the processes again right before its kills and leave, with
its reason, every candidate whose root pid is gone or now names a process with another start
time, ending only the candidates whose identity held, since a platform tree kill follows a reused
pid. Of each such tree it SHALL hand the kill only the pids still listed with the start time the
plan read, with those start times, so that neither a per-pid taskkill nor a POSIX signal names a
pid a newer process took.

**Evidence:** `scripts/agent-harness/reaper/reap.constant.mjs:21`,
`scripts/agent-harness/reaper/reap.mjs:201-277`, `scripts/agent-harness/reaper/platform.mjs:122-125`,
`scripts/agent-harness/reaper/platform.mjs:174-247`

#### Scenario: a reused pid by the kill

- **GIVEN** two candidates, the root of one ended and its pid taken by a newer process by the time
  of the kill
- **WHEN** the reaper runs with `--kill`
- **THEN** it ends the other one only, prints the first as left with its reason and exits 0
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a candidate whose pid names another process by its kill is left, and the rest are ended"

#### Scenario: a reused pid inside a tree

- **GIVEN** a candidate ended pid by pid on Windows, one of whose pids below its root a newer
  process has taken by the time of the kill
- **WHEN** the reaper runs with `--kill`
- **THEN** its taskkill names every pid of the tree but that one, and the tree reads as ended
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a tree ended pid by pid leaves a pid that names another process by its kill"

### Requirement: REAP-13 — A session starts by naming the MCP servers that cannot start

The `SessionStart` hook `scripts/agent-harness/reaper/session-start.mjs` SHALL, before the reaper
runs, read the checkout's `.mcp.json` and MCP catalog and, for every `.mcp.json` server whose args
start with `scripts/mcp/launch.mjs`, name a catalog server and whose area the session's
`ATL_MCP_AREA` starts, check that `node_modules/<package>/<entry>` exists; when any is missing it
prints one line naming those servers and `pnpm install`. It prints nothing
without a `.mcp.json` or when every such entry is there. The check and the reaper share one
budget, the reaper's bound plus its margin: a check that outlasts it prints one stderr line and
the reaper does not run, and a check that throws prints one stderr line, the hook exiting 0
either way.

**Evidence:** `scripts/agent-harness/reaper/mcp-check.mjs:48-90`,
`scripts/agent-harness/reaper/session-start.mjs:50-68`,
`scripts/agent-harness/reaper/session-start.mjs:81-123`

#### Scenario: entries that are missing

- **GIVEN** a `.mcp.json` with three launcher servers, one of them installed, a server that runs
  `npx` and a remote URL, and the catalog of the three
- **WHEN** the MCP check reads the tree
- **THEN** it returns one line naming the two missing servers, in order, and `pnpm install`,
  and nothing about the other two servers
- **Test:** `scripts/agent-harness/reaper/mcp-check.test.mjs` › "the MCP check names every launcher server whose entry is missing, and the install command"

#### Scenario: nothing to say

- **GIVEN** a tree with no `.mcp.json`, and one whose every launcher server is installed
- **WHEN** the MCP check reads each
- **THEN** it returns nothing for both
- **Test:** `scripts/agent-harness/reaper/mcp-check.test.mjs` › "the MCP check says nothing without a .mcp.json, or when every entry is installed"

#### Scenario: a server its area holds off

- **GIVEN** three missing launcher servers, two of the area `mobile` and one of `web`, and
  `ATL_MCP_AREA` set to `web`, `mobile`, `none` and empty
- **WHEN** the MCP check reads the tree under each
- **THEN** it names the web one, the two mobile ones, nothing, and all three
- **Test:** `scripts/agent-harness/reaper/mcp-check.test.mjs` › "the MCP check leaves out a server whose area ATL_MCP_AREA holds off"

#### Scenario: the hook prints the line

- **GIVEN** a check that returns a line, one that returns nothing and one that throws
- **WHEN** the session-start script runs each, with a reaper that ends nothing
- **THEN** the first prints that line before the reaper's, the second prints only the reaper's,
  the third prints one stderr line, and each returns 0
- **Test:** `scripts/agent-harness/reaper/session-start.test.mjs` › "the session hook prints the MCP check's line first, and a check that throws costs one stderr line"

#### Scenario: a check that hangs

- **GIVEN** a check whose promise never settles, and a short budget
- **WHEN** the session-start script runs, in the test's process and then in a process of its own
- **THEN** it prints one stderr line saying the check outlasted the budget, runs no reaper, and
  returns 0, and the process exits 0, never Node's unsettled-await exit 13
- **Test:** `scripts/agent-harness/reaper/session-start.test.mjs` › "a hung MCP check ends within the hook's budget, and the hook exits 0"
- **Test:** `scripts/agent-harness/reaper/session-start.test.mjs` › "a hung MCP check still lets the hook process exit 0 with its one line"

### Requirement: REAP-14 — A launcher server is an MCP server the reaper may end

The `mcp-server` family of `.agents/contracts/process-reaper.json` SHALL also match node running
the script `scripts/mcp/launch.mjs`, the command line the OS shows for a server the MCP launcher
started, whatever `process.argv` the launcher then sets, so that the reaper ends an orphaned
launcher server with its tree under the family's rules; it SHALL match neither a node process that
runs another script nor a test run of the launcher, and a launcher server whose session still
runs is no orphan. The entry is a change to a rule file the owner asked for, on 2026-11-26 in
Certifipago and on 2026-12-03 for the template, quoted in the change that added it
(openspec/changes/archive/2026-12-03-mcp-sweep-and-measure).

**Evidence:** `.agents/contracts/process-reaper.json:16-46`,
`.agents/contracts/process-reaper.json:28-31`, `.agents/contracts/process-reaper.json:45`

#### Scenario: an orphaned launcher server

- **GIVEN** a process table with an orphaned `node scripts/mcp/launch.mjs metro` older than the
  grace period
- **WHEN** the reaper plans
- **THEN** it plans that process as a candidate of the `mcp-server` family
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned launcher server is an mcp-server orphan"

#### Scenario: a launcher server with its session

- **GIVEN** the same process whose parent is the running session
- **WHEN** the reaper plans
- **THEN** it plans nothing for it
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a launcher server whose session still runs is left alone"

#### Scenario: another script, or a test run of the launcher

- **GIVEN** orphaned `node scripts/mcp/other.mjs metro` and `node --test scripts/mcp/launch.test.mjs`
- **WHEN** the reaper plans
- **THEN** neither is a candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned node process that runs another script is not a launcher server"
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned test run of the launcher is not a launcher server"

#### Scenario: a real orphaned launcher

- **GIVEN** a launcher server whose session died, on a real machine
- **WHEN** the reaper runs with `--kill`
- **THEN** it ends that server's tree, and leaves a launcher whose session runs
- **Test:** Not covered — this port runs no reaper in kill mode; Certifipago's verify report of its change 2026-11-25-mcp-by-area records that live run on 2026-11-26, and a red run without the entry
